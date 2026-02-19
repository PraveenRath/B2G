const { OpenAI } = require('openai');

const openai = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
});

exports.analyzeNeeds = async (req, res) => {
    try {
        const { description } = req.body;

        if (!description) {
            return res.status(400).json({ error: 'Description is required' });
        }

        const prompt = `
            As an expert humanitarian coordinator for SDG Goal 17, analyze this village situation and derive exactly 2 or 3 specific, fundable infrastructure needs.
            
            Village Leader Context: "${description}"

            Requirements for each suggestion:
            1. title: A professional, NGO-ready project title.
            2. desc: Write a compelling story-driven description. Start with the "Why" (the urgency) and end with the "What" (the specific solution). Focus on human impact.
            3. amount: A realistic, specific budget in INR (number).
            4. cat: Must be one of: "Water & Sanitation", "Education", "Healthcare", "Roads & Infrastructure", "Agriculture", "Electricity", "Other".

            The Goal: These will be shown to high-net-worth donors. Use authoritative but empathetic language. 
            Respond ONLY with the raw JSON array. Do not add any text before or after the JSON.
        `;

        const response = await openai.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                { role: "system", content: "You are a rural development assistant specialized in translating village problems into fundable projects in JSON format." },
                { role: "user", content: prompt }
            ],
            temperature: 0.7,
        });

        const content = response.choices[0].message.content;

        // Find the JSON part in case there's any preamble
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            throw new Error('AI failed to return valid JSON suggested needs');
        }

        const suggestions = JSON.parse(jsonMatch[0]);
        res.json({ suggestions });

    } catch (error) {
        console.error('❌ AI Analysis Error:', error);

        // Return more specific error message if available
        let errorMessage = 'AI analysis failed. Please try again or use Direct Submission.';
        if (error.status === 401) errorMessage = 'OpenAI API key is invalid. Please check your .env file.';
        if (error.status === 429) errorMessage = 'OpenAI quota exceeded or too many requests.';

        res.status(500).json({
            error: errorMessage,
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};
