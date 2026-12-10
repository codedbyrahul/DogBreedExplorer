export type NumericRange = { min: number; max: number };

export type BreedImage = {
  url: string;
  thumb?: string;
  medium?: string;
  large?: string;
  attribution?: {
    author?: string;
    license?: string;
    source_url?: string;
  };
};

export type Breed = {
  id: string;
  type: string;
  attributes: {
    name: string;
    description: string;
    hypoallergenic: boolean;
    life: NumericRange;
    male_weight: NumericRange;
    female_weight: NumericRange;
    male_height: NumericRange;
    female_height: NumericRange;
    origin: { country?: string; region?: string; era?: string };
    coat: { type?: string; length?: string; colors?: string[] };
    traits: Record<string, number | string[]>;
    other_names: string[];
    recognized_by: string[];
    images: BreedImage[];
  };
  relationships?: { group?: { data?: { id: string } } };
};

export type BreedGroup = { id: string; attributes: { name: string } };
export type BreedDataset = {
  breeds: Breed[];
  groups: BreedGroup[];
  syncedAt: number;
};
