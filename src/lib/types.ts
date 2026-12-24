export type Region = {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  blurb: string;
  sort_order: number;
  governorate_count: number;
  population: number;
};

export type GovernorateCard = {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  tagline: string;
  capital_ar: string;
  capital_en: string;
  population: number;
  population_year: number;
  area_km2: number;
  density_per_km2: number;
  sort_order: number;
  featured_order: number | null;
  region_slug: string;
  region_name_ar: string;
  region_name_en: string;
  card_image: string | null;
  hero_image: string | null;
  site_count: number;
  unesco_count: number;
  gallery_count: number;
};

export type Fact = { id: number; kind: 'fact' | 'practical'; label: string; value: string };
export type Site = { id: number; name_ar: string; kind: string; description: string; unesco: boolean };
export type TimelineEvent = { id: number; year_label: string; description: string };

export type Photo = {
  id: number;
  filename: string;
  kind: 'hero' | 'card' | 'gallery';
  caption: string;
  credit_name: string;
  credit_license: string;
  source_title: string | null;
  source_url: string | null;
};

export type GovernorateDetail = GovernorateCard & {
  pull_quote: string;
  story: string[];
  facts: Fact[];
  sites: Site[];
  timeline: TimelineEvent[];
  photos: Photo[];
};

export type Neighbour = { slug: string; name_ar: string };

export type ShortlistEntry = GovernorateCard & {
  entry_id: number;
  note: string;
  saved_at: string;
};

export type Stats = {
  governorates: number;
  regions: number;
  sites: number;
  unesco_sites: number;
  photos: number;
  population: number;
  area_km2: number;
};
