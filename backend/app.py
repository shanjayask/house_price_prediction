from flask import Flask, jsonify, request
from flask_cors import CORS
import joblib
import os
import pandas as pd
import json
import urllib.error
import urllib.request

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "house_price_model.pkl")

bundle = joblib.load(MODEL_PATH)

model = bundle["model"]
feature_columns = bundle["feature_columns"]
input_columns = bundle["input_columns"]
default_values = bundle["default_values"]
categorical_defaults = bundle["categorical_defaults"]


@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "SquareFootIQ Backend is running!"})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "model_loaded": True,
        "model_name": type(model).__name__,
        "feature_count": len(feature_columns),
        "input_count": len(input_columns)
    })


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Please provide property details."}), 400

        # Start with the training dataset's default property values.
        row = {}

        for column in input_columns:
            if column in categorical_defaults:
                row[column] = categorical_defaults[column]
            else:
                row[column] = default_values.get(column, 0)

        # Read the property details sent by the frontend.
        land_area = float(data.get("land_area_sqft", 0))
        built_up_area = float(data.get("built_up_area_sqft", 0))
        bedrooms = int(data.get("bedrooms", 3))
        bathrooms = float(data.get("bathrooms", 2))
        property_age = int(data.get("property_age", 10))
        quality = int(data.get("quality_score", 7))
        condition = int(data.get("condition_score", 5))

        if land_area <= 0 or built_up_area <= 0:
            return jsonify({
                "error": "Land area and built-up area must be greater than zero."
            }), 400

        # Map the available frontend details to model input features.
        values = {
            "LotArea": land_area,
            "GrLivArea": built_up_area,
            "BedroomAbvGr": bedrooms,
            "FullBath": int(bathrooms),
            "HalfBath": 1 if bathrooms % 1 >= 0.5 else 0,
            "YearBuilt": max(1872, min(2010, 2026 - property_age)),
            "OverallQual": max(1, min(10, quality)),
            "OverallCond": max(1, min(10, condition))
        }

        for column, value in values.items():
            if column in row:
                row[column] = value

        # Convert the property details into the format used during training.
        input_df = pd.DataFrame([row], columns=input_columns)
        encoded_df = pd.get_dummies(input_df)
        encoded_df = encoded_df.reindex(
            columns=feature_columns,
            fill_value=0
        )

        predicted_price = float(model.predict(encoded_df)[0])

        return jsonify({
            "status": "success",
            "predicted_price_usd": round(predicted_price, 2),
            "currency": "USD",
            "model_name": type(model).__name__,
            "notice": "Experimental prediction using the US Ames Housing dataset. Not validated for Indian property markets."
        })

    except (TypeError, ValueError):
        return jsonify({
            "error": "Please enter valid numeric property details."
        }), 400

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500


@app.route("/generate-image", methods=["POST"])
def generate_image():
    """Generate a project-specific exterior visualization using Gemini Image."""
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return jsonify({
            "error": "Image generation is not configured. Set GEMINI_API_KEY in the backend environment and restart Flask."
        }), 503

    data = request.get_json(silent=True) or {}
    text_fields = (
        "description", "style", "building_type", "exterior_color", "window_style",
        "balcony_design", "roof_style", "materials", "garden_style",
    )
    details = {
        field: str(data.get(field, "")).strip()[:600]
        for field in text_fields
    }
    try:
        width = float(data.get("land_width_ft", 40))
        depth = float(data.get("land_depth_ft", 60))
        floors = max(1, min(10, int(data.get("floors", 2))))
        bedrooms = max(0, min(30, int(data.get("bedrooms", 3))))
        bathrooms = max(1, min(30, int(data.get("bathrooms", 2))))
    except (TypeError, ValueError):
        return jsonify({"error": "Plot dimensions and room counts must be valid numbers."}), 400

    if width <= 0 or depth <= 0:
        return jsonify({"error": "Plot width and depth must be greater than zero."}), 400

    prompt = (
        "Create a photorealistic, professional architectural exterior visualization of a real, buildable home. "
        "Show one complete residence from a clear front three-quarter street-level view in a 16:9 landscape composition. "
        "Do not add text, labels, watermarks, collages, or floor-plan diagrams. Follow this design brief closely:\n"
        f"Description: {details['description'] or 'A thoughtfully planned family home.'}\n"
        f"Building type: {details['building_type'] or 'Residence'}\n"
        f"Architectural style: {details['style'] or 'Modern'}\n"
        f"Plot: {width:g} ft wide by {depth:g} ft deep.\n"
        f"Floors: {floors}; bedrooms: {bedrooms}; bathrooms: {bathrooms}.\n"
        f"Exterior palette: {details['exterior_color'] or 'Warm neutral tones'}.\n"
        f"Windows: {details['window_style'] or 'Contemporary energy-efficient glazing'}.\n"
        f"Balcony: {details['balcony_design'] or 'Proportionate to the facade'}.\n"
        f"Roof: {details['roof_style'] or 'A roof suited to the architecture'}.\n"
        f"Materials: {details['materials'] or 'Durable natural materials'}.\n"
        f"Landscape: {details['garden_style'] or 'Simple climate-appropriate planting'}."
    )
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": "16:9", "imageSize": "1K"},
        },
    }).encode("utf-8")
    api_request = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1/models/gemini-3.1-flash-image:generateContent",
        data=payload,
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )

    try:
        with urllib.request.urlopen(api_request, timeout=150) as response:
            result = json.loads(response.read())
    except urllib.error.HTTPError as error:
        if error.code == 429:
            return jsonify({"error": "The image service is busy or its usage limit was reached. Please try again later."}), 429
        if error.code in (400, 403, 404):
            return jsonify({"error": "Gemini could not generate this image. Check that the API key is valid and image generation is enabled for the project."}), 502
        return jsonify({"error": "The image generation provider returned an error. Please try again."}), 502
    except (urllib.error.URLError, TimeoutError):
        return jsonify({"error": "Could not reach Gemini image generation. Check the backend internet connection and try again."}), 502
    except (json.JSONDecodeError, OSError):
        return jsonify({"error": "The image generation provider returned an unreadable response."}), 502

    for candidate in result.get("candidates", []):
        for part in candidate.get("content", {}).get("parts", []):
            image = part.get("inlineData") or part.get("inline_data")
            if image and image.get("data"):
                mime_type = image.get("mimeType") or image.get("mime_type") or "image/png"
                if mime_type not in ("image/png", "image/jpeg", "image/webp"):
                    return jsonify({"error": "The image service returned an unsupported image format."}), 502
                return jsonify({
                    "status": "success",
                    "image_data": image["data"],
                    "mime_type": mime_type,
                    "model": "gemini-3.1-flash-image",
                })

    return jsonify({"error": "Gemini did not return an image for this request. Please revise the description and try again."}), 502


if __name__ == "__main__":
    app.run(debug=True, port=5000)
