const WebsiteSettings = require('../models/WebsiteSettings');
const asyncHandler = require('../utils/asyncHandler');

async function getOrCreate() {
  let doc = await WebsiteSettings.findOne();
  if (!doc) doc = await WebsiteSettings.create({});
  return doc;
}

exports.get = asyncHandler(async (req, res) => {
  const doc = await getOrCreate();
  res.json({ success: true, settings: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await getOrCreate();
  Object.assign(doc, req.body);
  await doc.save();
  res.json({ success: true, settings: doc });
});
