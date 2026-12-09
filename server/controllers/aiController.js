const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/aiService');
const cloudinaryService = require('../services/cloudinaryService');
const path = require('path');

/**
 * POST /api/ai/analyze
 * Lets the frontend preview the AI's analysis of an uploaded photo BEFORE
 * the citizen confirms and actually creates the complaint (see section 5,
 * step 3-4 and section 36 "AI human confirmation" of the spec). The image
 * is uploaded once here; its resulting URL is passed back so the frontend
 * can re-use it when the citizen confirms, instead of re-uploading.
 */
const analyzeImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please attach an image to analyze.' });
  }

  const localPath = req.file.path;
  const analysis = await aiService.analyzeImage({
    imagePath: localPath,
    mimeType: req.file.mimetype,
    originalName: req.file.originalname,
  });

  const uploadResult = await cloudinaryService.uploadImage(localPath);

  res.json({
    analysis,
    image: {
      url: uploadResult.url,
      provider: uploadResult.provider,
      publicId: uploadResult.publicId,
    },
    lowConfidenceWarning: analysis.confidence < 0.6
      ? 'AI confidence is low. Please verify the issue category before submitting.'
      : null,
  });
});

module.exports = { analyzeImage };
