const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const app = express();
const port = 8000;

app.use(cors({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['*']
}));

// Configure multer for file uploads (store in memory for direct passing to Gemini API)
const upload = multer({ storage: multer.memoryStorage() });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// MultiBranchAnalysis schema definition for Gemini Structured Outputs
const MultiBranchAnalysisSchema = {
    type: "OBJECT",
    description: "Type of input detected: can be exactly either 'shopping_list' or 'identity_card'.",
    properties: {
        type: {
            type: "STRING",
            description: "Type of input detected: can be exactly either 'shopping_list' or 'identity_card'."
        },
        shopping_list: {
            type: "OBJECT",
            description: "Populated if type is shopping_list.",
            nullable: true,
            properties: {
                items: {
                    type: "ARRAY",
                    description: "List of substituted ingredients for the grocery run.",
                    items: {
                        type: "OBJECT",
                        properties: {
                            original_ingredient: { type: "STRING", description: "The original ingredient found in the recipe." },
                            healthy_alternative: { type: "STRING", description: "Heart-healthy substitute for the ingredient." },
                            reasoning: { type: "STRING", description: "Medical reasoning for the substitution." }
                        },
                        required: ["original_ingredient", "healthy_alternative", "reasoning"]
                    }
                }
            },
            required: ["items"]
        },
        identity_card: {
            type: "OBJECT",
            description: "Populated if type is identity_card.",
            nullable: true,
            properties: {
                who: { type: "STRING", description: "Who is in the photo." },
                where: { type: "STRING", description: "Where was the photo taken." },
                when: { type: "STRING", description: "When was the photo taken (era/decade)." },
                context: { type: "STRING", description: "General context to assist cognitive recall." }
            },
            required: ["who", "where", "when", "context"]
        }
    },
    required: ["type"]
};

app.post('/analyze', upload.single('file'), async (req, res) => {
    try {
        const use_mock = req.body.use_mock === 'true' || req.body.use_mock === true;
        const mock_type = req.body.mock_type || 'recipe_mock';

        if (use_mock) {
            try {
                const mocks = JSON.parse(fs.readFileSync('mock_data.json', 'utf8'));
                const result = mocks[mock_type] || mocks['recipe_mock'];
                if (!result) return res.status(500).json({ detail: "Mock data not found" });
                return res.json(result);
            } catch (err) {
                return res.status(500).json({ detail: "Mock data not found or error reading mock_data.json" });
            }
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({ detail: "GEMINI_API_KEY is not set." });
        }

        if (!req.file) {
            return res.status(400).json({ detail: "No file uploaded" });
        }

        let mimeType = req.file.mimetype;
        if (!mimeType || !mimeType.startsWith('image/')) {
            mimeType = 'image/jpeg';
        }

        const prompt = `
    You are 'Dadi's Digital Lens', an AI assistant that bridges messy elderly heritage data into structured health and cognitive supports.
    Analyze the uploaded image. Determine if it is a 'Handwritten Recipe' or an 'Old Photo'.
    
    If it is a 'Handwritten Recipe' (Branch A):
    1. Perform OCR to extract text and ingredients.
    2. Output a structured 'shopping_list' substituting salt, sugar, and unhealthy fats with heart-healthy alternatives, providing the reasoning.
    
    If it is an 'Old Photo' (Branch B):
    1. Perform Visual Analysis to identify era, culture, who is there, and where it happened.
    2. Output a structured 'identity_card' detailing Who, Where, When, and context to assist with cognitive recall.

    Respond with structured JSON strictly following the MultiBranchAnalysis schema. Only populate the shopping_list or identity_card based on your determination.
    `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash',
            contents: [
                prompt,
                { inlineData: { data: req.file.buffer.toString("base64"), mimeType: mimeType } }
            ],
            config: {
                responseMimeType: "application/json",
                responseSchema: MultiBranchAnalysisSchema,
                temperature: 0.2,
            }
        });

        const resultText = response.text;
        res.json(JSON.parse(resultText));

    } catch (error) {
        console.error("Error analyzing file:", error);
        res.status(500).json({ detail: error.toString() });
    }
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Dadi's Digital Lens Bridge listening at http://0.0.0.0:${port}`);
});
