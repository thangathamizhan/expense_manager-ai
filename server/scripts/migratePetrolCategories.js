import "dotenv/config";
import mongoose from "mongoose";
import Expense from "../models/expense.js";

const isApply = process.argv.includes("--apply");
const fuelPattern = /\b(petrol|fuel|gasoline|diesel|gas station)\b/i;

const main = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGO_URL;
  if (!uri) throw new Error("MONGO_URI is not defined in .env");

  await mongoose.connect(uri);

  const records = await Expense.find({
    $or: [
      { category: /^Petrol$/i },
      {
        category: /^Transport$/i,
        $or: [
          { subcategory: /^Petrol$/i },
          { description: fuelPattern }
        ]
      }
    ]
  }).select("_id amount date paymentMethod merchant description category subcategory");

  const toChange = records.filter((record) =>
    record.category !== "Transport" ||
    record.subcategory !== "Petrol"
  );

  console.log(JSON.stringify({
    mode: isApply ? "apply" : "dry-run",
    matchingRecords: records.length,
    recordsToChange: toChange.length
  }, null, 2));

  if (isApply) {
    let changed = 0;
    for (const record of toChange) {
      const result = await Expense.updateOne(
        {
          _id: record._id,
          $or: [
            { category: { $ne: "Transport" } },
            { subcategory: { $ne: "Petrol" } }
          ]
        },
        {
          $set: {
            category: "Transport",
            subcategory: "Petrol"
          }
        }
      );
      changed += result.modifiedCount;
    }
    console.log(JSON.stringify({ applied: true, changedRecords: changed }, null, 2));
  } else {
    console.log("Preview only. Re-run with --apply to change the development database.");
  }

  await mongoose.disconnect();
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
