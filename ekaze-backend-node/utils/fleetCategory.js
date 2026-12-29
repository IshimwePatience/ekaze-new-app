const { Op } = require('sequelize');

// Company / driver fleet categories.
// Every company that existed before this feature is a heavy truck company.
const HEAVY_TRUCK = 'heavy_truck';
const VIP_CARS = 'vip_cars'; // "Abasare"
const FLEET_CATEGORIES = [HEAVY_TRUCK, VIP_CARS];

const FLEET_CATEGORY_LABELS = {
  [HEAVY_TRUCK]: 'Heavy Truck',
  [VIP_CARS]: 'VIP Cars (Abasare)'
};

/** Returns a valid category, or null when the input is not recognised. */
const normalizeFleetCategory = (raw) => {
  const v = String(raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['vip', 'vip_car', 'vip_cars', 'abasare'].includes(v)) return VIP_CARS;
  if (['heavy', 'heavy_truck', 'heavy_trucks', 'truck'].includes(v)) return HEAVY_TRUCK;
  return null;
};

const categoryOfCompany = (company) =>
  normalizeFleetCategory(company && company.company_category) || HEAVY_TRUCK;

const normalizeLicenceNumber = (raw) => {
  const v = String(raw || '').trim().toUpperCase();
  return v || null;
};

/**
 * VIP (Abasare) drivers must have a driving licence (number, category, expiry),
 * and the licence number must not belong to another driver, because it is used
 * to identify the driver. Returns an error message, or null when valid.
 */
const validateVipLicence = async ({ Worker, licenceNumber, licenceType, licenceExpiry, excludeWorkerId = null, excludeUserId = null }) => {
  if (!licenceNumber) return "A driver's licence number is required for VIP Cars (Abasare) drivers.";
  if (!licenceType) return "A driver's licence category is required for VIP Cars (Abasare) drivers.";
  if (!licenceExpiry) return "A driver's licence expiry date is required for VIP Cars (Abasare) drivers.";

  const expiry = new Date(licenceExpiry);
  if (!isNaN(expiry.getTime()) && expiry < new Date(new Date().toDateString())) {
    return "The driver's licence has expired. VIP Cars (Abasare) drivers need a valid licence.";
  }

  const where = { driving_licence_number: licenceNumber }; // stored uppercased
  const notConditions = [];
  if (excludeWorkerId) notConditions.push({ id: excludeWorkerId });
  if (excludeUserId) notConditions.push({ user_id: excludeUserId });
  if (notConditions.length) where[Op.not] = { [Op.or]: notConditions };

  const clash = await Worker.findOne({ where, attributes: ['id'] });
  if (clash) return `Driver's licence number ${licenceNumber} is already registered to another driver.`;
  return null;
};

module.exports = {
  HEAVY_TRUCK,
  VIP_CARS,
  FLEET_CATEGORIES,
  FLEET_CATEGORY_LABELS,
  normalizeFleetCategory,
  categoryOfCompany,
  normalizeLicenceNumber,
  validateVipLicence
};
