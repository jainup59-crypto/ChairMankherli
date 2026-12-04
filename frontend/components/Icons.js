import {
  Brush, Building2, Bus, ClipboardList, Construction, Droplet, Flame, HeartPulse, House, Landmark, Lightbulb,
  MapPin, PawPrint, Recycle, Route, School, TreePine, TriangleAlert, Waves, Wifi, Zap,
} from 'lucide-react';

/** Vibhag ke icon: DB me key (jaise "zap") save hoti hai */
export const DEPT_ICONS = {
  zap: { Icon: Zap, label: 'बिजली' },
  droplet: { Icon: Droplet, label: 'पानी' },
  brush: { Icon: Brush, label: 'सफाई' },
  route: { Icon: Route, label: 'सड़क' },
  waves: { Icon: Waves, label: 'नाली' },
  lightbulb: { Icon: Lightbulb, label: 'स्ट्रीट लाइट' },
  heart: { Icon: HeartPulse, label: 'स्वास्थ्य' },
  clipboard: { Icon: ClipboardList, label: 'योजना' },
  construction: { Icon: Construction, label: 'अतिक्रमण / निर्माण' },
  paw: { Icon: PawPrint, label: 'पशु' },
  pin: { Icon: MapPin, label: 'अन्य' },
  building: { Icon: Building2, label: 'भवन' },
  house: { Icon: House, label: 'आवास' },
  school: { Icon: School, label: 'शिक्षा' },
  tree: { Icon: TreePine, label: 'पार्क / पेड़' },
  bus: { Icon: Bus, label: 'परिवहन' },
  fire: { Icon: Flame, label: 'अग्निशमन' },
  recycle: { Icon: Recycle, label: 'कचरा' },
  wifi: { Icon: Wifi, label: 'नेटवर्क' },
  landmark: { Icon: Landmark, label: 'कार्यालय' },
  alert: { Icon: TriangleAlert, label: 'खतरा' },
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
