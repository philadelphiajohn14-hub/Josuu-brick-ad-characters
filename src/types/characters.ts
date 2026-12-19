export type CharacterId =
  | 'main'
  | 'char2'
  | 'char3'
  | 'char4'
  | 'char5'
  | 'char6'
  | 'char7';

export type ViewMode = 'lineup' | 'solo';

export type CameraPreset = 'hero' | 'front' | 'side' | 'back' | 'top';

export type LightingPreset = 'josuu' | 'studio';

export type MainPose = 'wave' | 'hero';

export type MainOutfit = 'photo' | 'hoodie';

export type MainHeadwear = 'cap_phones' | 'hair_phones' | 'hair';

export type ExportFormat = 'glb' | 'gltf' | 'obj';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  subtitle: string;
  accentColor: string;
  outfitSummary: string;
  accessories: string;
}

export const CHARACTER_LIST: CharacterMeta[] = [
  {
    id: 'main',
    name: 'Main (You)',
    subtitle: 'Backwards Cap, Headphones & Graphic Tee',
    accentColor: '#2554FF',
    outfitSummary:
      'Rolled-cuff black graphic tee, cargo pants with belt strap, blue-white sneakers',
    accessories:
      'Backwards cap with silver buckle & tuft, circular headphones, smartwatch',
  },
  {
    id: 'char2',
    name: 'Marcus',
    subtitle: 'Charcoal Zip Hoodie',
    accentColor: '#4F566B',
    outfitSummary: 'Open charcoal hoodie over white tee, dark cargo pants',
    accessories: 'Coily fade, silver pendant chain',
  },
  {
    id: 'char3',
    name: 'Maya',
    subtitle: 'Long Braids & Cream Cargo',
    accentColor: '#E0C7A8',
    outfitSummary: 'Black crop tank, cream wide cargo pants, gold-buckle belt',
    accessories: 'Full head box braids, gold hoop earrings, gold bracelet',
  },
  {
    id: 'char4',
    name: 'Devon',
    subtitle: 'Shades & Black Tee',
    accentColor: '#7C3AED',
    outfitSummary: 'Matte black crew tee, dark trousers, black-white sneakers',
    accessories: 'Square sunglasses, silver Cuban chain, smartwatch',
  },
  {
    id: 'char5',
    name: 'Zoe',
    subtitle: 'High Bun & Purple Top',
    accentColor: '#8B5CF6',
    outfitSummary: 'Vibrant purple collared top, tailored black trousers',
    accessories: 'Sculpted high bun, gold hoop earrings, gold-buckle belt',
  },
  {
    id: 'char6',
    name: 'Jordan',
    subtitle: 'Cream Overshirt & Glasses',
    accentColor: '#D6C6B2',
    outfitSummary: 'Open cream button overshirt, charcoal inner tee & pants',
    accessories: 'Thick-frame rectangular glasses, dark chain',
  },
  {
    id: 'char7',
    name: 'Nia',
    subtitle: 'Bob Braids & White Crop',
    accentColor: '#E5E7EB',
    outfitSummary: 'Crisp white crop tank, black high-waisted trousers',
    accessories: 'Full shoulder-length braids, gold hoop earrings, belt',
  },
];
