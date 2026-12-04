import {
  Brush, Building2, Bus, ClipboardList, Construction, Droplet, Flame, HeartPulse, House, Landmark, Lightbulb,
  MapPin, PawPrint, Recycle, Route, School, TreePine, TriangleAlert, Waves, Wifi, Zap,
} from 'lucide-react';

/** Vibhag ke icon: DB me key (jaise "zap") save hoti hai */
export const DEPT_ICONS = {
  zap: { Icon: Zap, label: 'बिजली', en: 'Electricity' },
  droplet: { Icon: Droplet, label: 'पानी', en: 'Water' },
  brush: { Icon: Brush, label: 'सफाई', en: 'Sanitation' },
  route: { Icon: Route, label: 'सड़क', en: 'Road' },
  waves: { Icon: Waves, label: 'नाली', en: 'Drain' },
  lightbulb: { Icon: Lightbulb, label: 'स्ट्रीट लाइट', en: 'Street light' },
  heart: { Icon: HeartPulse, label: 'स्वास्थ्य', en: 'Health' },
  clipboard: { Icon: ClipboardList, label: 'योजना', en: 'Scheme' },
  construction: { Icon: Construction, label: 'अतिक्रमण / निर्माण', en: 'Encroachment / Construction' },
  paw: { Icon: PawPrint, label: 'पशु', en: 'Animals' },
  pin: { Icon: MapPin, label: 'अन्य', en: 'Other' },
  building: { Icon: Building2, label: 'भवन', en: 'Building' },
  house: { Icon: House, label: 'आवास', en: 'Housing' },
  school: { Icon: School, label: 'शिक्षा', en: 'Education' },
  tree: { Icon: TreePine, label: 'पार्क / पेड़', en: 'Park / Trees' },
  bus: { Icon: Bus, label: 'परिवहन', en: 'Transport' },
  fire: { Icon: Flame, label: 'अग्निशमन', en: 'Fire' },
  recycle: { Icon: Recycle, label: 'कचरा', en: 'Garbage' },
  wifi: { Icon: Wifi, label: 'नेटवर्क', en: 'Network' },
  landmark: { Icon: Landmark, label: 'कार्यालय', en: 'Office' },
  alert: { Icon: TriangleAlert, label: 'खतरा', en: 'Danger' },
};

// purane DB records me emoji ho to bhi sahi icon dikhe
const EMOJI_TO_KEY = {
  '⚡': 'zap', '💧': 'droplet', '🧹': 'brush', '🛣️': 'route', '🛣': 'route', '🚰': 'waves', '💡': 'lightbulb',
  '🏥': 'heart', '📋': 'clipboard', '🚧': 'construction', '🐄': 'paw', '📌': 'pin',
};
const SLUG_TO_KEY = {
  bijli: 'zap', pani: 'droplet', safai: 'brush', sadak: 'route', naali: 'waves', streetlight: 'lightbulb',
  swasthya: 'heart', yojana: 'clipboard', atikraman: 'construction', pashu: 'paw', anya: 'pin',
};

export function deptIconKey(icon, slug) {
  if (icon && DEPT_ICONS[icon]) return icon;
  if (icon && EMOJI_TO_KEY[icon]) return EMOJI_TO_KEY[icon];
  if (slug && SLUG_TO_KEY[slug]) return SLUG_TO_KEY[slug];
  return 'pin';
}

export function DeptIcon({ icon, slug, className = 'h-5 w-5', ...rest }) {
  const { Icon } = DEPT_ICONS[deptIconKey(icon, slug)];
  return <Icon className={className} aria-hidden="true" {...rest} />;
}
