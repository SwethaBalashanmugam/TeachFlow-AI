import os
import json

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai


# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError(
        "GEMINI_API_KEY is missing from your .env file"
    )


# ============================================================
# GEMINI CLIENT
# ============================================================

client = genai.Client(
    api_key=GEMINI_API_KEY
)


# ============================================================
# FLASK APPLICATION
# ============================================================

app = Flask(__name__)


# ============================================================
# HOME PAGE
# ============================================================

@app.route("/")
def home():
    return render_template("index.html")


# ============================================================
# AI LESSON API
# ============================================================

@app.route("/lesson", methods=["POST"])
def lesson():

    try:

        # ----------------------------------------------------
        # GET REQUEST DATA
        # ----------------------------------------------------

        data = request.get_json(silent=True)

        if not data:
            return jsonify({
                "error": "No data received."
            }), 400

        topic = data.get("topic", "").strip()

        if not topic:
            return jsonify({
                "error": "Please enter a topic."
            }), 400


        print("\n======================================")
        print("📚 Creating lesson")
        print("Topic:", topic)
        print("======================================")


        # ----------------------------------------------------
        # AI PROMPT
        # ----------------------------------------------------

        prompt = f"""
You are TeachFlow AI, an expert and friendly teacher.

Teach the following topic to a college student:

{topic}

The student wants to learn through a digital
handwritten whiteboard lesson.

Create exactly 6 simple teaching steps.

Each step must contain:

- title
- handwriting
- explanation
- duration

Return ONLY valid JSON.

Use exactly this format:

{{
    "topic": "{topic}",
    "steps": [
        {{
            "title": "Step 1",
            "handwriting": "Short text written on the whiteboard",
            "explanation": "Simple teacher-style explanation",
            "duration": 5
        }}
    ]
}}

Rules:

1. Create exactly 6 steps.
2. Start with the basics.
3. Explain one concept at a time.
4. Use simple language.
5. Include an example.
6. For programming topics, include simple code.
7. For mathematical topics, show calculations.
8. Keep handwriting short and clear.
9. Make explanations sound like a teacher speaking.
10. The final step must be a recap.
11. Duration must be between 4 and 8 seconds.
12. Do not use Markdown.
13. Do not use ```json.
14. Return ONLY JSON.
"""


        # ----------------------------------------------------
        # SEND TO GEMINI
        # ----------------------------------------------------

        print("🤖 Sending request to Gemini...")


        response = client.models.generate_content(
            model="gemini-3-flash-preview",
            contents=prompt
        )


        print("✅ Gemini response received")


        # ----------------------------------------------------
        # GET RESPONSE TEXT
        # ----------------------------------------------------

        text = response.text.strip()


        print("\n========== AI RESPONSE ==========")
        print(text)
        print("=================================\n")


        # ----------------------------------------------------
        # REMOVE MARKDOWN CODE BLOCKS
        # ----------------------------------------------------

        if text.startswith("```json"):
            text = text[7:]

        elif text.startswith("```"):
            text = text[3:]

        if text.endswith("```"):
            text = text[:-3]

        text = text.strip()


        # ----------------------------------------------------
        # CONVERT RESPONSE TO JSON
        # ----------------------------------------------------

        try:

            lesson_data = json.loads(text)

        except json.JSONDecodeError:

            # Try extracting JSON object

            start = text.find("{")
            end = text.rfind("}")

            if start == -1 or end == -1:
                raise ValueError(
                    "Gemini returned an invalid response."
                )

            json_text = text[start:end + 1]

            lesson_data = json.loads(
                json_text
            )


        # ----------------------------------------------------
        # VALIDATE RESPONSE
        # ----------------------------------------------------

        if "steps" not in lesson_data:

            raise ValueError(
                "Gemini did not return lesson steps."
            )


        if not isinstance(
            lesson_data["steps"],
            list
        ):

            raise ValueError(
                "Lesson steps have an invalid format."
            )


        if len(lesson_data["steps"]) == 0:

            raise ValueError(
                "Gemini returned no lesson steps."
            )


        # ----------------------------------------------------
        # CLEAN LESSON STEPS
        # ----------------------------------------------------

        cleaned_steps = []


        for i, step in enumerate(
            lesson_data["steps"]
        ):

            try:
                duration = int(
                    step.get("duration", 5)
                )
            except:
                duration = 5


            # Keep duration between 4 and 8

            duration = max(
                4,
                min(8, duration)
            )


            cleaned_steps.append({

                "title": str(
                    step.get(
                        "title",
                        f"Step {i + 1}"
                    )
                ),

                "handwriting": str(
                    step.get(
                        "handwriting",
                        ""
                    )
                ),

                "explanation": str(
                    step.get(
                        "explanation",
                        ""
                    )
                ),

                "duration": duration

            })


        # ----------------------------------------------------
        # FINAL RESPONSE
        # ----------------------------------------------------

        final_lesson = {

            "topic": lesson_data.get(
                "topic",
                topic
            ),

            "steps": cleaned_steps

        }


        print(
            f"✅ Lesson created with "
            f"{len(cleaned_steps)} steps."
        )


        return jsonify(
            final_lesson
        )


    # ========================================================
    # JSON ERROR
    # ========================================================

    except json.JSONDecodeError as error:

        print("\n❌ JSON ERROR:")
        print(error)

        return jsonify({

            "error":
                "AI returned an invalid lesson format."

        }), 500


    # ========================================================
    # GENERAL ERROR
    # ========================================================

    except Exception as error:

        print("\n❌ ERROR:")
        print(error)

        return jsonify({

            "error": str(error)

        }), 500


# ============================================================
# HEALTH CHECK
# ============================================================

@app.route("/health")
def health():

    return jsonify({

        "status": "TeachFlow AI is running",
        "gemini": "configured"

    })


# ============================================================
# START SERVER
# ============================================================

if __name__ == "__main__":

    print()
    print("======================================")
    print("🚀 TeachFlow AI")
    print("======================================")
    print("💻 Laptop:")
    print("   http://127.0.0.1:5000")
    print()
    print("📱 For mobile:")
    print("   Use your laptop's IPv4 address")
    print("   Example: http://192.168.1.5:5000")
    print("======================================")
    print()


    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )