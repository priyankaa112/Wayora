/**
 * Upgrade all curated destinations with Goibibo + Airbnb providers.
 * This script rewrites hotel arrays via AST-free string replacement targeting
 * the exact structure — works even with smart-quote characters in the source.
 */
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'lib', 'data', 'curated-destinations.ts');
let src = fs.readFileSync(filePath, 'utf8');

// Helper: build hotel object string with proper indentation
function hotelBlock(fields) {
  const lines = ['      {'];
  for (const [k, v] of Object.entries(fields)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'string') lines.push(`        ${k}: ${JSON.stringify(v)},`);
    else if (typeof v === 'boolean') lines.push(`        ${k}: ${v},`);
    else if (typeof v === 'number') lines.push(`        ${k}: ${v},`);
    else if (Array.isArray(v)) lines.push(`        ${k}: [${v.map(x => JSON.stringify(x)).join(', ')}],`);
  }
  lines.push('      },');
  return lines.join('\n');
}

// ----- PARIS hotels array replacement -----
const parisHotels = [
  hotelBlock({ name: 'Generator Paris', type: 'HOSTEL', tier: 'BUDGET', pricePerNight: 48, rating: 4.4, ratingCount: 2140, providerType: 'AIRBNB', superhost: false, propertyBadge: 'AIRBNB VERIFIED STAY', roomType: 'Private Room in Designer Hostel', lat: 48.8789, lng: 2.3687, address: '9-11 Place du Colonel Fabien, Paris', amenities: ['Rooftop Bar', 'Free WiFi', 'Cafe', 'Vibrant Social Hub'], bookingUrl: 'https://www.airbnb.com/s/Paris--France/homes' }),
  hotelBlock({ name: 'Hotel Pavillon de la Reine', type: 'BOUTIQUE', tier: 'MODERATE', pricePerNight: 185, rating: 4.8, ratingCount: 3850, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO VERIFIED 5★', roomType: 'Garden Courtyard King Room', lat: 48.8566, lng: 2.3622, address: 'Place des Vosges, Marais, Paris', amenities: ['Historic Courtyard Garden', 'Spa & Wellness', 'Breakfast Buffet', 'Central Location'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-paris-ct/' }),
  hotelBlock({ name: 'Le Meurice - Dorchester Collection', type: 'LUXURY', tier: 'LUXURY', pricePerNight: 780, rating: 4.9, ratingCount: 4120, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO PALACE 5★', roomType: 'Belle Epoque Grand Suite with Tuileries View', lat: 48.8653, lng: 2.3286, address: '228 Rue de Rivoli, Paris', amenities: ['Michelin 2-Star Dining', 'Tuileries Garden View', 'Spa Valmont', 'Butler Service'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-paris-ct/' }),
  hotelBlock({ name: 'Montmartre Artist Loft with Sacre-Coeur View', type: 'APARTMENT', tier: 'MODERATE', pricePerNight: 115, rating: 4.97, ratingCount: 248, providerType: 'AIRBNB', superhost: true, hostName: 'Sophie (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Artist Apartment with Basilica View', lat: 48.8867, lng: 2.3431, address: 'Montmartre, 75018 Paris', amenities: ['Sacre-Coeur Terrace View', 'Artists Studio Space', 'French Press Coffee', 'Quiet Night Quarter'], bookingUrl: 'https://www.airbnb.com/s/Paris--France/homes' }),
  hotelBlock({ name: 'Cozy Marais Studio near Jewish Quarter', type: 'APARTMENT', tier: 'BUDGET', pricePerNight: 72, rating: 4.90, ratingCount: 162, providerType: 'AIRBNB', superhost: true, hostName: 'Pierre (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Cozy Studio in Historic Building', lat: 48.8566, lng: 2.3522, address: 'Le Marais, 75004 Paris', amenities: ['Walk to Pompidou Center', 'Boulangerie Downstairs', 'Metro 2 mins', 'Fully Equipped Kitchen'], bookingUrl: 'https://www.airbnb.com/s/Paris--France/homes' }),
];

// ----- ROME hotels -----
const romeHotels = [
  hotelBlock({ name: 'The RomeHello Hostel', type: 'HOSTEL', tier: 'BUDGET', pricePerNight: 40, rating: 4.7, ratingCount: 1980, providerType: 'AIRBNB', superhost: false, propertyBadge: 'AIRBNB VERIFIED STAY', roomType: 'Private Room in Street Art Hostel', lat: 41.9021, lng: 12.4922, address: 'Via Torino 45, Rome', amenities: ['Central Location', 'Street Art Murals', 'Bar & Lounge', 'Air Conditioning'], bookingUrl: 'https://www.airbnb.com/s/Rome--Italy/homes' }),
  hotelBlock({ name: 'Artemide Hotel Roma', type: 'HOTEL', tier: 'MODERATE', pricePerNight: 155, rating: 4.8, ratingCount: 5620, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO VERIFIED 4★', roomType: 'Superior Wellness Room', lat: 41.9004, lng: 12.4938, address: 'Via Nazionale 22, Rome', amenities: ['Rooftop Terrace Lounge', 'Spa & Wellness Centre', 'Buffet Breakfast', 'Steps to Termini'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-rome-ct/' }),
  hotelBlock({ name: 'Hotel de Russie, Rocco Forte', type: 'LUXURY', tier: 'LUXURY', pricePerNight: 720, rating: 4.9, ratingCount: 3870, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO PALACE 5★', roomType: 'Garden Suite with Pincio Hill View', lat: 41.9065, lng: 12.4813, address: 'Via del Babuino 9, Rome', amenities: ['Terraced Secret Garden', 'Stravinskij Bar', 'Luxury Spa', 'Cyclist Concierge'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-rome-ct/' }),
  hotelBlock({ name: 'Trastevere Rooftop Terrace Apartment', type: 'APARTMENT', tier: 'MODERATE', pricePerNight: 98, rating: 4.95, ratingCount: 334, providerType: 'AIRBNB', superhost: true, hostName: 'Marco (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Rooftop Apartment with City Panorama', lat: 41.8872, lng: 12.4682, address: 'Trastevere, Rome', amenities: ['Private Rooftop Terrace', 'City & Dome Panorama', 'Espresso Machine', 'Walk to Campo de Fiori'], bookingUrl: 'https://www.airbnb.com/s/Rome--Italy/homes' }),
  hotelBlock({ name: 'Cozy Prati Studio near Vatican', type: 'APARTMENT', tier: 'BUDGET', pricePerNight: 65, rating: 4.88, ratingCount: 198, providerType: 'AIRBNB', superhost: true, hostName: 'Giulia (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Modern Studio Apartment', lat: 41.9067, lng: 12.4603, address: 'Prati, Rome', amenities: ['10 min walk to Vatican', 'Fully Equipped Kitchen', 'Air Conditioning', 'Neighborhood Trattoria'], bookingUrl: 'https://www.airbnb.com/s/Rome--Italy/homes' }),
];

// ----- BALI hotels -----
const baliHotels = [
  hotelBlock({ name: 'Arya Wellness Retreat & Hostel Ubud', type: 'HOSTEL', tier: 'BUDGET', pricePerNight: 28, rating: 4.7, ratingCount: 1540, providerType: 'AIRBNB', superhost: false, propertyBadge: 'AIRBNB VERIFIED STAY', roomType: 'Private Room in Wellness Retreat', lat: -8.5069, lng: 115.2625, address: 'Jl. Raya Ubud, Gianyar, Bali', amenities: ['Infinity Pool', 'Morning Yoga Classes', 'Plant-based Cafe', 'Rice Field Views'], bookingUrl: 'https://www.airbnb.com/s/Bali--Indonesia/homes' }),
  hotelBlock({ name: 'Plataran Ubud Hotel & Spa', type: 'RESORT', tier: 'MODERATE', pricePerNight: 95, rating: 4.8, ratingCount: 4210, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO VERIFIED 4★', roomType: 'Rice Paddy View Pool Villa', lat: -8.5192, lng: 115.2638, address: 'Pengosekan, Ubud, Gianyar, Bali', amenities: ['Rice Paddy Infinity Views', 'Twin Pools', 'Balinese Spa', 'Cooking Classes'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-bali-ct/' }),
  hotelBlock({ name: 'Four Seasons Resort Bali at Jimbaran Bay', type: 'LUXURY', tier: 'LUXURY', pricePerNight: 580, rating: 4.9, ratingCount: 5680, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO LUXURY 5★', roomType: 'Ocean View Pavilion Villa with Private Pool', lat: -8.7832, lng: 115.1662, address: 'Jimbaran Bay, Bali', amenities: ['Private Plunge Pools', 'Balinese Water Palace Spa', 'Cooking Academy', 'Sunset Bay View'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-bali-ct/' }),
  hotelBlock({ name: 'Private Jungle Treehouse Villa near Tegalalang', type: 'RESORT', tier: 'LUXURY', pricePerNight: 220, rating: 4.98, ratingCount: 142, providerType: 'AIRBNB', superhost: true, hostName: 'Wayan (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Private Treehouse Villa', lat: -8.4295, lng: 115.2749, address: 'Tegalalang Rice Terrace, Ubud, Bali', amenities: ['Private Infinity Pool', 'Jungle Canopy Breakfast', 'Balinese Massage Pavilion', 'Organic Garden'], bookingUrl: 'https://www.airbnb.com/s/Bali--Indonesia/homes' }),
  hotelBlock({ name: 'Seminyak Tropical Garden Bungalow', type: 'APARTMENT', tier: 'MODERATE', pricePerNight: 65, rating: 4.92, ratingCount: 288, providerType: 'AIRBNB', superhost: true, hostName: 'Ketut (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Garden Bungalow with Splash Pool', lat: -8.6897, lng: 115.1618, address: 'Seminyak, Badung, Bali', amenities: ['Private Splash Pool', 'Tropical Garden', 'Walk to Beach 5 min', 'Moped Rental Available'], bookingUrl: 'https://www.airbnb.com/s/Bali--Indonesia/homes' }),
];

// ----- LONDON hotels -----
const londonHotels = [
  hotelBlock({ name: 'Wombats City Hostel London', type: 'HOSTEL', tier: 'BUDGET', pricePerNight: 45, rating: 4.6, ratingCount: 3240, providerType: 'AIRBNB', superhost: false, propertyBadge: 'AIRBNB VERIFIED STAY', roomType: 'Private En-Suite Room in Boutique Hostel', lat: 51.5113, lng: -0.0682, address: '7 Dock St, London E1 8JN', amenities: ['Historic Victorian Vaults', 'Wombar Bar', 'Shared Kitchen', 'Central Courtyard'], bookingUrl: 'https://www.airbnb.com/s/London--United-Kingdom/homes' }),
  hotelBlock({ name: 'The Hoxton, Holborn', type: 'BOUTIQUE', tier: 'MODERATE', pricePerNight: 180, rating: 4.7, ratingCount: 7840, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO VERIFIED 4★', roomType: 'Shoebox Cool Room with City Views', lat: 51.5173, lng: -0.1205, address: '199-206 High Holborn, London WC1V 7BD', amenities: ['Vibrant All-Day Lobby', 'Hox Coffee & Bar', 'Flexible Check-in', 'Walk to Covent Garden'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-london-ct/' }),
  hotelBlock({ name: 'Claridges Art Deco Grand Hotel', type: 'LUXURY', tier: 'LUXURY', pricePerNight: 850, rating: 4.9, ratingCount: 5610, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO PALACE 5★', roomType: 'Grand Art Deco Suite with Mayfair Views', lat: 51.5118, lng: -0.1483, address: 'Brook Street, Mayfair, London W1K 4HR', amenities: ['Gordon Ramsay Restaurant', 'Art Deco Foyer', 'Davies and Brook Fine Dining', 'Royal Suite'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-london-ct/' }),
  hotelBlock({ name: 'Notting Hill Victorian Townhouse Apartment', type: 'APARTMENT', tier: 'MODERATE', pricePerNight: 165, rating: 4.95, ratingCount: 318, providerType: 'AIRBNB', superhost: true, hostName: 'James (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Victorian Townhouse Floor', lat: 51.5107, lng: -0.2015, address: 'Notting Hill, London W11', amenities: ['Portobello Market Doorstep', 'Period Fireplaces', 'Private Garden Terrace', 'Quiet Garden Square'], bookingUrl: 'https://www.airbnb.com/s/London--United-Kingdom/homes' }),
  hotelBlock({ name: 'Modern Shoreditch Loft near Brick Lane', type: 'APARTMENT', tier: 'BUDGET', pricePerNight: 95, rating: 4.89, ratingCount: 204, providerType: 'AIRBNB', superhost: true, hostName: 'Emma (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Industrial Chic Loft', lat: 51.5231, lng: -0.0763, address: 'Shoreditch, London E1', amenities: ['Walk to Brick Lane Markets', 'Exposed Brick & Steel', 'Roof Terrace Access', 'Artisan Coffee Shop Below'], bookingUrl: 'https://www.airbnb.com/s/London--United-Kingdom/homes' }),
];

// ----- DUBAI hotels -----
const dubaiHotels = [
  hotelBlock({ name: 'Rove Downtown Dubai', type: 'HOTEL', tier: 'BUDGET', pricePerNight: 85, rating: 4.7, ratingCount: 7840, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO VERIFIED 4★', roomType: 'Burj Khalifa View Loft Room', lat: 25.1972, lng: 55.2744, address: 'Downtown Dubai, Opposite Dubai Mall, Zabeel 2', amenities: ['Burj Khalifa View Rooms', 'Free High-Speed WiFi', 'Outdoor Saltwater Pool', '24h Gym'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-dubai-ct/' }),
  hotelBlock({ name: 'Al Seef Heritage Hotel Dubai, Curio Collection by Hilton', type: 'BOUTIQUE', tier: 'MODERATE', pricePerNight: 165, rating: 4.7, ratingCount: 4320, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO HERITAGE 4★', roomType: 'Arabian Courtyard Creek View Room', lat: 25.2638, lng: 55.3082, address: 'Al Seef, Dubai Creek Historic Area', amenities: ['Traditional Arabian Architecture', 'Creek Promenade View', 'Infinity Pool', 'Authentic Dining'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-dubai-ct/' }),
  hotelBlock({ name: 'Atlantis The Palm', type: 'RESORT', tier: 'LUXURY', pricePerNight: 620, rating: 4.8, ratingCount: 12400, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO ICONIC 5★', roomType: 'Coral Ocean View Suite with Waterpark Access', lat: 25.1304, lng: 55.1171, address: 'Crescent Road, Palm Jumeirah, Dubai', amenities: ['Aquaventure Waterpark Included', 'Private White Sand Beach', 'The Lost Chambers Aquarium', 'Celebrity Chef Dining'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-dubai-ct/' }),
  hotelBlock({ name: 'Luxury Palm Jumeirah Villa with Private Pool', type: 'RESORT', tier: 'LUXURY', pricePerNight: 420, rating: 4.97, ratingCount: 186, providerType: 'AIRBNB', superhost: true, hostName: 'Khalid (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire 4BHK Private Palm Villa', lat: 25.1172, lng: 55.1385, address: 'Palm Jumeirah Frond F, Dubai', amenities: ['Private Infinity Pool', 'Direct Beachfront', 'Buggy Included', 'Panoramic Burj Al Arab View'], bookingUrl: 'https://www.airbnb.com/s/Dubai--United-Arab-Emirates/homes' }),
  hotelBlock({ name: 'Modern Dubai Marina Penthouse with Skyline Views', type: 'APARTMENT', tier: 'MODERATE', pricePerNight: 185, rating: 4.93, ratingCount: 274, providerType: 'AIRBNB', superhost: true, hostName: 'Sarah (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire High-Floor Marina Penthouse', lat: 25.0763, lng: 55.1304, address: 'Dubai Marina, Dubai', amenities: ['Marina & Skyline Panorama', 'Infinity Pool on Floor 42', 'Gym & Concierge', 'JBR Beach 5 min Walk'], bookingUrl: 'https://www.airbnb.com/s/Dubai--United-Arab-Emirates/homes' }),
];

// ----- MUMBAI hotels -----
const mumbaiHotels = [
  hotelBlock({ name: 'Zostel Mumbai (Bandra)', type: 'HOSTEL', tier: 'BUDGET', pricePerNight: 22, rating: 4.5, ratingCount: 2840, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO BUDGET VALUE', roomType: 'Private Room in Designer Backpacker Hostel', lat: 19.0607, lng: 72.8362, address: 'Chapel Road, Bandra West, Mumbai', amenities: ['Rooftop Chill Zone', 'Free WiFi', 'Cafe & Bar', 'Events & Workshops'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-mumbai-ct/' }),
  hotelBlock({ name: 'The Taj Mahal Palace, Mumbai', type: 'LUXURY', tier: 'LUXURY', pricePerNight: 420, rating: 4.9, ratingCount: 18420, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO ICONIC 5★', roomType: 'Sea View Heritage Grand Luxury Room', lat: 18.9219, lng: 72.8347, address: 'Apollo Bunder, Colaba, Mumbai', amenities: ['Gateway of India View', 'Jiva Grande Spa', 'Wasabi by Morimoto', 'Palace Concierge Butler'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-mumbai-ct/' }),
  hotelBlock({ name: 'ITC Grand Central, Mumbai', type: 'HOTEL', tier: 'MODERATE', pricePerNight: 125, rating: 4.7, ratingCount: 6210, providerType: 'GOIBIBO', propertyBadge: 'GOIBIBO VERIFIED 5★', roomType: 'Executive Club Deluxe Room', lat: 19.0186, lng: 72.8503, address: 'Dr. Babasaheb Ambedkar Road, Parel, Mumbai', amenities: ['Grand Central Dining', 'Rooftop Pool', 'Kaya Kalp Spa', 'Free WiFi'], bookingUrl: 'https://www.goibibo.com/hotels/hotels-in-mumbai-ct/' }),
  hotelBlock({ name: 'Bandra Sea-Facing Cottage with Terrace Garden', type: 'APARTMENT', tier: 'MODERATE', pricePerNight: 78, rating: 4.95, ratingCount: 168, providerType: 'AIRBNB', superhost: true, hostName: 'Priya (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Portuguese Heritage Cottage', lat: 19.0450, lng: 72.8183, address: 'Carter Road, Bandra West, Mumbai', amenities: ['Sea-Facing Terrace', 'Portuguese Tile Heritage', 'Coconut Palms Garden', 'Walk to Bandstand'], bookingUrl: 'https://www.airbnb.com/s/Mumbai--India/homes' }),
  hotelBlock({ name: 'Colaba Heritage Apartment near Gateway of India', type: 'APARTMENT', tier: 'BUDGET', pricePerNight: 42, rating: 4.88, ratingCount: 220, providerType: 'AIRBNB', superhost: true, hostName: 'Rishi (Superhost)', propertyBadge: 'AIRBNB SUPERHOST', roomType: 'Entire Art Deco Period Apartment', lat: 18.9262, lng: 72.8313, address: 'Colaba Causeway, Mumbai', amenities: ['10 min to Gateway of India', 'Leopold Cafe Nearby', 'Art Deco Period Interiors', 'Full Kitchen'], bookingUrl: 'https://www.airbnb.com/s/Mumbai--India/homes' }),
];

// Now replace the hotels arrays in the source
function replaceHotelsBlock(src, destKey, newHotels) {
  // Find the destination block
  const destMarker = `  ${destKey}: {`;
  const destStart = src.indexOf(destMarker);
  if (destStart < 0) { console.error(`Could not find destination: ${destKey}`); return src; }
  
  // Find "hotels: [" after the dest marker
  const hotelsMarker = '    hotels: [';
  const hotelsStart = src.indexOf(hotelsMarker, destStart);
  if (hotelsStart < 0) { console.error(`Could not find hotels block for: ${destKey}`); return src; }
  
  // Find the closing "],\n    attractions" or "],\n  },"
  let depth = 0;
  let idx = hotelsStart + hotelsMarker.length;
  let closingIdx = -1;
  while (idx < src.length) {
    if (src[idx] === '[') depth++;
    else if (src[idx] === ']') {
      if (depth === 0) { closingIdx = idx; break; }
      depth--;
    }
    idx++;
  }
  
  if (closingIdx < 0) { console.error(`Could not find closing ] for hotels in: ${destKey}`); return src; }
  
  const newHotelsContent = '\n' + newHotels.join('\n') + '\n    ';
  const newSrc = src.substring(0, hotelsStart + hotelsMarker.length) + newHotelsContent + src.substring(closingIdx);
  return newSrc;
}

src = replaceHotelsBlock(src, 'paris', parisHotels);
src = replaceHotelsBlock(src, 'rome', romeHotels);
src = replaceHotelsBlock(src, 'bali', baliHotels);
src = replaceHotelsBlock(src, 'london', londonHotels);
src = replaceHotelsBlock(src, 'dubai', dubaiHotels);
src = replaceHotelsBlock(src, 'mumbai', mumbaiHotels);

// Also add localCurrency / isInIndia to the fallback generator at the bottom
src = src.replace(
  "  return {\n    city: cityName,\n    country: countryName,",
  "  return {\n    city: cityName,\n    country: countryName,\n    localCurrency: 'USD',\n    isInIndia: false,"
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('Done! All hotels upgraded with Goibibo & Airbnb providers.');
