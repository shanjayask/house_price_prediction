import { DESIGN_IMAGE_ASSETS, STYLE_GALLERY, type ArchitecturalStyleName } from "../data/designPresets";

export interface HouseDesignInput {
  prompt: string;
  style: ArchitecturalStyleName | string;
  exteriorColor: string;
  windowStyle: string;
  balconyDesign: string;
  roofStyle: string;
  preferredMaterials: string;
  gardenStyle: string;
  landWidth?: number;
  landDepth?: number;
  floors?: number;
  bedrooms?: number;
  bathrooms?: number;
  buildingType?: string;
}

export interface HouseDesignResult {
  isAiImageApiConnected: boolean;
  sourceLabel: string;
  conceptTitle: string;
  svgVariant: "modern" | "minimalist" | "duplex" | "mediterranean";
  referenceImage: string;
  style: string;
  floors: number;
  bedrooms: number;
  bathrooms: number;
  roofStyle: string;
  suggestedMaterials: string[];
  originalIdeaSummary: string;
  improvedConceptSummary: string;
  narrative: string;
  elevationNotes: {
    exterior: string;
    frontElevation: string;
    sideElevation: string;
  };
}

<<<<<<< HEAD
export async function generateArchitecturalImage(input: HouseDesignInput): Promise<string> {
  const apiUrl =
    (import.meta.env.VITE_ML_API_URL as string | undefined)?.replace(/\/$/, "") ||
    "http://127.0.0.1:5000";
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/generate-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: input.prompt,
        style: input.style,
        land_width_ft: input.landWidth,
        land_depth_ft: input.landDepth,
        floors: input.floors,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        building_type: input.buildingType,
        exterior_color: input.exteriorColor,
        window_style: input.windowStyle,
        balcony_design: input.balconyDesign,
        roof_style: input.roofStyle,
        materials: input.preferredMaterials,
        garden_style: input.gardenStyle,
      }),
    });
  } catch {
    throw new Error("The image service is unavailable. Start the Flask backend and try again.");
  }

  let data: { status?: string; image_data?: string; mime_type?: string; error?: string };
  try {
    data = await response.json();
  } catch {
    throw new Error("The image service returned an unreadable response.");
  }
  if (!response.ok || data.status !== "success" || !data.image_data) {
    throw new Error(data.error || "Unable to generate the architectural image.");
  }
  return `data:${data.mime_type || "image/png"};base64,${data.image_data}`;
}

=======
>>>>>>> origin/main
export function generateHouseDesignSync(input: HouseDesignInput): HouseDesignResult {
  const galleryMatch = STYLE_GALLERY.find((s) => s.id === input.style) || STYLE_GALLERY[0];
  const floors = Math.max(1, Number(input.floors) || 2);
  const bedrooms = Math.max(0, Number(input.bedrooms) || 3);
  const bathrooms = Math.max(1, Number(input.bathrooms) || 2);

  const suggestedMaterials = [
    input.preferredMaterials || galleryMatch.defaultMaterials,
    `${input.roofStyle || galleryMatch.defaultRoof} with heat-reflective insulation`,
    `${input.windowStyle || "Floor-to-ceiling low-E double glazing"} in ${input.exteriorColor || galleryMatch.defaultColor}`,
    `${input.gardenStyle || "Permeable natural stone courtyard & native planting"}`,
  ];

  const conceptTitle = `${input.style} ${floors}-Storey ${input.buildingType || "Residence"}`;

  const originalIdeaSummary =
    input.prompt && input.prompt.trim().length > 10
      ? input.prompt.trim()
      : `I want a ${floors}-floor ${input.style.toLowerCase()} ${
          input.buildingType?.toLowerCase() || "house"
        } with ${bedrooms} bedrooms, ${bathrooms} bathrooms, and a balcony.`;

  const improvedConceptSummary = `A refined ${input.style.toLowerCase()} ${floors}-floor ${
    input.buildingType?.toLowerCase() || "residence"
  } featuring ${
    bedrooms > 0 ? `${bedrooms} proportioned bedrooms, ` : ""
  }${bathrooms} bathrooms, a sunlit open-plan living-dining spine, functional kitchen with utility buffer, ${
    floors > 1 ? "an upper-floor family lounge, " : ""
  }${input.balconyDesign?.toLowerCase() || "front balcony overhang"}, and dedicated car parking.`;

  const narrative = `Organized for a ${input.landWidth || 40} ft × ${
    input.landDepth || 60
  } ft plot, this ${input.style.toLowerCase()} concept balances passive cross-ventilation with ${
    input.exteriorColor || galleryMatch.defaultColor
  } tones, ${input.windowStyle || "panoramic fenestration"}, and a ${
    input.roofStyle || galleryMatch.defaultRoof
  }.`;

  return {
    isAiImageApiConnected: false,
<<<<<<< HEAD
    sourceLabel: "Sample fallback architectural image · Gemini image generation available",
=======
    sourceLabel: "Reference Architectural Visualization (Sample Image — AI Image API Not Connected)",
>>>>>>> origin/main
    conceptTitle,
    svgVariant: galleryMatch.svgVariant,
    referenceImage: galleryMatch.image || DESIGN_IMAGE_ASSETS.heroVilla,
    style: input.style,
    floors,
    bedrooms,
    bathrooms,
    roofStyle: input.roofStyle || galleryMatch.defaultRoof,
    suggestedMaterials,
    originalIdeaSummary,
    improvedConceptSummary,
    narrative,
    elevationNotes: {
      exterior: `3/4 reference perspective illustrating ${input.style} massing, ${input.balconyDesign}, and landscaped entry.`,
      frontElevation: `Front facade (${input.landWidth || 40} ft width) featuring ${input.windowStyle} and shaded entry portico.`,
      sideElevation: `Side elevation (${input.landDepth || 60} ft depth) showing stairwell light well and floor-to-floor proportions.`,
    },
  };
}
