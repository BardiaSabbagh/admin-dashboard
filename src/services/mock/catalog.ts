// Static reference data used by the seed generator.

export const CATEGORIES = [
  { id: 'cat-smartphones', name: 'Smartphones', slug: 'smartphones' },
  { id: 'cat-laptops', name: 'Laptops', slug: 'laptops' },
  { id: 'cat-monitors', name: 'Monitors', slug: 'monitors' },
  { id: 'cat-headphones', name: 'Headphones', slug: 'headphones' },
  { id: 'cat-keyboards', name: 'Keyboards', slug: 'keyboards' },
  { id: 'cat-accessories', name: 'Computer Accessories', slug: 'accessories' },
  { id: 'cat-gaming', name: 'Gaming', slug: 'gaming' },
  { id: 'cat-smarthome', name: 'Smart Home', slug: 'smart-home' },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

export interface CatalogProduct {
  name: string;
  brand: string;
  category: CategorySlug;
  price: number;
  description: string;
}

export const CATALOG: CatalogProduct[] = [
  { name: 'Nova X15 Pro 256GB', brand: 'Nova', category: 'smartphones', price: 1099, description: '6.7" OLED display, triple 48MP camera system and all-day battery life.' },
  { name: 'Pixelon 9 128GB', brand: 'Pixelon', category: 'smartphones', price: 799, description: 'Clean Android experience with a computational camera and 7 years of updates.' },
  { name: 'Orbit S24 Ultra 512GB', brand: 'Orbit', category: 'smartphones', price: 1299, description: 'Flagship phone with integrated stylus, 200MP camera and titanium frame.' },
  { name: 'Nova SE 64GB', brand: 'Nova', category: 'smartphones', price: 429, description: 'Compact, affordable and fast — the essential smartphone.' },
  { name: 'Lumen Book Air 13"', brand: 'Lumen', category: 'laptops', price: 1199, description: 'Fanless ultraportable with 18-hour battery and a Liquid Retina display.' },
  { name: 'Vertex Pro 16 RTX', brand: 'Vertex', category: 'laptops', price: 2399, description: '16" creator laptop with RTX graphics, 32GB RAM and a 1TB SSD.' },
  { name: 'Orbit Galaxy Book 14', brand: 'Orbit', category: 'laptops', price: 1049, description: 'Thin and light 14" laptop with AMOLED touchscreen.' },
  { name: 'Ridge ThinkStation 15', brand: 'Ridge', category: 'laptops', price: 1549, description: 'Business laptop with legendary keyboard and enterprise security.' },
  { name: 'ClearView 27" 4K IPS', brand: 'ClearView', category: 'monitors', price: 449, description: '27-inch 4K UHD IPS monitor with HDR400 and USB-C 65W.' },
  { name: 'ClearView 34" UltraWide', brand: 'ClearView', category: 'monitors', price: 699, description: '34-inch curved WQHD ultrawide for multitasking and immersive gaming.' },
  { name: 'Vertex 24" 165Hz', brand: 'Vertex', category: 'monitors', price: 229, description: '24-inch Full HD esports monitor with 1ms response time.' },
  { name: 'Lumen Studio Display 5K', brand: 'Lumen', category: 'monitors', price: 1599, description: '27-inch 5K Retina display with 12MP camera and studio-quality mics.' },
  { name: 'Sonora QC Ultra', brand: 'Sonora', category: 'headphones', price: 429, description: 'Premium noise-cancelling over-ear headphones with spatial audio.' },
  { name: 'Sonora Buds Pro 2', brand: 'Sonora', category: 'headphones', price: 249, description: 'True wireless earbuds with adaptive ANC and wireless charging case.' },
  { name: 'Pulse Studio Monitor H1', brand: 'Pulse', category: 'headphones', price: 179, description: 'Closed-back studio headphones tuned for accurate monitoring.' },
  { name: 'Nova AirPods Max', brand: 'Nova', category: 'headphones', price: 549, description: 'High-fidelity over-ear headphones with computational audio.' },
  { name: 'KeyCraft K8 Mechanical', brand: 'KeyCraft', category: 'keyboards', price: 129, description: 'Hot-swappable 75% mechanical keyboard with Bluetooth and RGB.' },
  { name: 'KeyCraft Low Profile TKL', brand: 'KeyCraft', category: 'keyboards', price: 159, description: 'Slim tenkeyless keyboard with low-profile tactile switches.' },
  { name: 'Ridge MX Keys S', brand: 'Ridge', category: 'keyboards', price: 109, description: 'Quiet, backlit wireless keyboard for multi-device productivity.' },
  { name: 'Ridge MX Master 3S Mouse', brand: 'Ridge', category: 'accessories', price: 99, description: 'Ergonomic wireless mouse with 8K DPI sensor and quiet clicks.' },
  { name: 'Hubly 11-in-1 USB-C Dock', brand: 'Hubly', category: 'accessories', price: 149, description: 'Dual-display USB-C dock with 100W pass-through charging.' },
  { name: 'Hubly 2TB Portable SSD', brand: 'Hubly', category: 'accessories', price: 189, description: 'Pocket-size NVMe SSD with up to 1050MB/s transfer speed.' },
  { name: 'Pulse 1080p Webcam', brand: 'Pulse', category: 'accessories', price: 79, description: 'Full HD webcam with auto light correction and privacy shutter.' },
  { name: 'Vertex Strike Gaming Mouse', brand: 'Vertex', category: 'gaming', price: 69, description: 'Lightweight 59g gaming mouse with 26K DPI optical sensor.' },
  { name: 'Vertex Arena Headset', brand: 'Vertex', category: 'gaming', price: 129, description: 'Wireless gaming headset with 7.1 surround and detachable mic.' },
  { name: 'Orbit Play Controller', brand: 'Orbit', category: 'gaming', price: 69, description: 'Wireless controller with haptic feedback and adaptive triggers.' },
  { name: 'Pulse XL Gaming Mousepad', brand: 'Pulse', category: 'gaming', price: 39, description: 'Extended micro-textured cloth mousepad with stitched edges.' },
  { name: 'Homely Smart Speaker', brand: 'Homely', category: 'smart-home', price: 99, description: 'Voice assistant speaker with room-filling sound and smart home hub.' },
  { name: 'Homely Video Doorbell', brand: 'Homely', category: 'smart-home', price: 179, description: '2K HDR video doorbell with package detection and night vision.' },
  { name: 'Lumi Smart Bulb 4-Pack', brand: 'Lumi', category: 'smart-home', price: 59, description: 'Color smart bulbs with scheduling, scenes and voice control.' },
  { name: 'Homely Thermostat E', brand: 'Homely', category: 'smart-home', price: 139, description: 'Energy-saving smart thermostat with learning schedules.' },
  { name: 'Lumi Security Cam 2-Pack', brand: 'Lumi', category: 'smart-home', price: 119, description: 'Indoor/outdoor 1080p cameras with two-way audio.' },
  { name: 'Pixelon Tab 11', brand: 'Pixelon', category: 'smartphones', price: 499, description: '11" tablet with stylus support, ideal for notes and media.' },
  { name: 'Vertex Blade 15 Gaming', brand: 'Vertex', category: 'gaming', price: 1899, description: '15.6" 240Hz gaming laptop with RTX graphics and per-key RGB.' },
  { name: 'ClearView Portable 15.6"', brand: 'ClearView', category: 'monitors', price: 189, description: 'Portable USB-C monitor for travel and second-screen setups.' },
  { name: 'KeyCraft Numpad Pro', brand: 'KeyCraft', category: 'keyboards', price: 49, description: 'Wireless mechanical numpad with programmable keys.' },
];

export const FIRST_NAMES = [
  'Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'Elijah', 'Sophia', 'James', 'Isabella', 'Lucas',
  'Mia', 'Mason', 'Amelia', 'Ethan', 'Harper', 'Logan', 'Evelyn', 'Aiden', 'Abigail', 'Jackson',
  'Emily', 'Sebastian', 'Ella', 'Mateo', 'Scarlett', 'Henry', 'Grace', 'Daniel', 'Chloe', 'Leo',
  'Zoe', 'Samuel', 'Nora', 'David', 'Lily', 'Omar', 'Layla', 'Arjun', 'Hana', 'Kenji',
  'Sara', 'Diego', 'Priya', 'Yusuf', 'Maya', 'Andre', 'Leila', 'Tomas', 'Ines', 'Felix',
];

export const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee',
  'Perez', 'Thompson', 'White', 'Harris', 'Clark', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen',
  'Nguyen', 'Patel', 'Kim', 'Chen', 'Sato', 'Rossi', 'Novak', 'Silva', 'Haddad', 'Fischer',
];

export const CITIES = [
  { city: 'New York', state: 'NY', postal: '10001' },
  { city: 'Los Angeles', state: 'CA', postal: '90012' },
  { city: 'Chicago', state: 'IL', postal: '60601' },
  { city: 'Houston', state: 'TX', postal: '77002' },
  { city: 'Phoenix', state: 'AZ', postal: '85004' },
  { city: 'Seattle', state: 'WA', postal: '98101' },
  { city: 'Denver', state: 'CO', postal: '80202' },
  { city: 'Boston', state: 'MA', postal: '02108' },
  { city: 'Austin', state: 'TX', postal: '73301' },
  { city: 'Portland', state: 'OR', postal: '97201' },
  { city: 'Miami', state: 'FL', postal: '33101' },
  { city: 'Atlanta', state: 'GA', postal: '30303' },
];

export const STREETS = ['Maple Ave', 'Oak St', 'Pine Rd', 'Cedar Ln', 'Elm St', 'Main St', 'Lakeview Dr', 'Sunset Blvd', 'Park Ave', 'River Rd'];
