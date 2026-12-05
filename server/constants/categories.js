// Predefined category SUGGESTIONS only. These are NOT enforced anywhere:
// users may save any non-empty category (max 50 chars).
const RAW_SUGGESTIONS = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Entertainment",
  "Education",
  "Rent",
  "Travel",
  "Personal Care",
  "Groceries",
  "Other",
];

export const TRANSPORT_SUBCATEGORIES = [
  "Petrol",
  "Public Transport",
  "Taxi / Cab",
  "Vehicle Maintenance",
  "Other Transport",
];

export const normalizeExpenseCategory = (category, subcategory = "") => {
  const normalizedCategory = String(category || "").trim();
  const normalizedSubcategory = String(subcategory || "").trim();
  const categoryLower = normalizedCategory.toLowerCase();
  const subcategoryLower = normalizedSubcategory.toLowerCase();

  if (
    subcategoryLower === "petrol" ||
    subcategoryLower === "fuel" ||
    ["petrol", "fuel", "gasoline"].includes(categoryLower)
  ) {
    return { category: "Transport", subcategory: "Petrol" };
  }

  if (categoryLower === "transport") {
    const knownSubcategory = TRANSPORT_SUBCATEGORIES.find(
      (item) => item.toLowerCase() === subcategoryLower
    );
    return {
      category: "Transport",
      subcategory: knownSubcategory || ""
    };
  }

  if (["taxi", "cab", "taxi / cab"].includes(categoryLower) || subcategoryLower === "taxi / cab") {
    return { category: "Transport", subcategory: "Taxi / Cab" };
  }

  if (categoryLower === "public transport" || subcategoryLower === "public transport") {
    return { category: "Transport", subcategory: "Public Transport" };
  }

  if (categoryLower === "vehicle maintenance" || subcategoryLower === "vehicle maintenance") {
    return { category: "Transport", subcategory: "Vehicle Maintenance" };
  }

  return {
    category: normalizedCategory || "Other",
    subcategory: ""
  };
};

// Remove duplicates ignoring case (keeps the first spelling)
export const uniqueIgnoreCase = (list) => {
  const seen = new Set();
  return list.filter((item) => {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const CATEGORY_SUGGESTIONS = uniqueIgnoreCase(RAW_SUGGESTIONS);
export const DEFAULT_CATEGORY = "Other";