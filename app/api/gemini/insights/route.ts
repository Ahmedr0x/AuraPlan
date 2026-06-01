import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { totalTasks, completedTasks, focusMinutes, activeStreak, dueTodayTasks } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      // Fallback with elegant mock insights if API key is not yet set up
      return NextResponse.json({
        insight: `You've completed ${completedTasks} of your ${totalTasks} tasks today! Keep it up to preserve your ${activeStreak}-day streak.`,
        quote: "The secret of getting ahead is getting started. — Mark Twain",
        isDemo: true,
      });
    }

    // Lazy initialization of the GenAI SDK
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const prompt = `
      You are the FocusFlow Productivity Coach. Review the following high-level stats for the user's day:
      - Total tasks defined: ${totalTasks}
      - Completed tasks: ${completedTasks}
      - Today's focus session time: ${focusMinutes} minutes
      - Streak: ${activeStreak} days
      - Tasks remaining due today: ${dueTodayTasks?.length || 0}
      
      Generate a motivating, friendly, and smart productivity insight analysis (exactly 1 sentence) followed by a short, fitting inspirational productivity quote.
      Return the output as a valid JSON object with EXACTLY the following format:
      {
        "insight": "1-sentence review emphasizing their strengths or suggesting a positive tip based on stats.",
        "quote": "Short inspirational quote"
      }
      Do not include any markdown backticks or explanations. Just return pure raw JSON.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.8,
      },
    });

    const parsedData = JSON.parse(response.text?.trim() || "{}");
    return NextResponse.json({
      insight: parsedData.insight || "You're making excellent strides towards your personal goals today.",
      quote: parsedData.quote || "Focus on being productive instead of busy. — Tim Ferriss",
      isDemo: false,
    });
  } catch (error: any) {
    console.error("Gemini Insights generator error:", error);
    return NextResponse.json(
      {
        insight: "Your progress is compounding. Every step counts towards mastery.",
        quote: "Action is the foundational key to all success. — Pablo Picasso",
        error: error.message,
      },
      { status: 200 } // Don't crash, return gracefully block
    );
  }
}
