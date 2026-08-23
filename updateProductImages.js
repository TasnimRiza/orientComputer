require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Product = require("./models/Product");
const PRODUCT_IMAGES = {
  "ORT-MB-B760M": "motherboard.jpg",
  "ORT-MON-24IPS": "monitor.jpg",
  "ORT-SSD-NV21TB": "ssd.jpg",
  "ORT-RAM-CVL16": "ram.svg",
  "ORT-KM-MK270": "keyboard.jpg",
  "ORT-CASE-SLM1": "case.jpg",
  "ORT-PSU-750B": "psu.svg",
  "ORT-UPS-3KVA-ON": "ups.svg",
  "ORT-UPS-1200": "ups-offline.svg",
  "ORT-IPS-800S": "ips.svg",
  "ORT-BAT-VRLA100": "battery.svg",
  "ORT-SOL-400M": "solar.jpg",
  "ORT-INV-10KW": "inverter.svg",
  "ORT-PRJ-MW550": "projector.svg",
  "ORT-WC-C270": "webcam.svg",
  "ORT-PRT-M15W": "printer.jpg",
  "ORT-IPP-820": "phone.svg",
};
async function run() {
  await connectDB();
  for (const [sku, file] of Object.entries(PRODUCT_IMAGES)) {
    const img = `/uploads/products/${file}`;
    await Product.updateOne({ sku }, { $set: { thumbnail: img, images: [img] } });
    console.log("[ok]", sku, "->", img);
  }
  await mongoose.disconnect();
}
run().catch((e) => { console.error(e); process.exit(1); });
