console.log("🔥 TeachFlow script.js loaded!");


// =====================================================
// GLOBAL VARIABLES
// =====================================================

let currentLesson = null;
let currentStep = 0;
let isPlaying = false;
let playTimer = null;


// =====================================================
// QUICK SUGGESTION BUTTON
// =====================================================

function setPrompt(topic) {

    console.log("BUTTON CLICKED:", topic);

    startLesson(topic);
}


// =====================================================
// START AI LESSON
// =====================================================

async function startLesson(topic) {

    console.log("START LESSON:", topic);


    if (!topic || topic.trim() === "") {

        alert("Please enter a topic.");

        return;
    }


    const chatArea =
        document.getElementById("chatArea");


    if (!chatArea) {

        console.error(
            "chatArea element not found!"
        );

        return;
    }


    // Show loading screen

    chatArea.innerHTML = `

        <div class="lesson-loading">

            <div class="loading-icon">
                ✍️
            </div>

            <h2>
                Creating your AI lesson...
            </h2>

            <p>
                TeachFlow AI is preparing
                your step-by-step lesson.
            </p>

        </div>

    `;


    console.log(
        "Sending request to /lesson..."
    );


    try {


        // ==========================================
        // SEND TOPIC TO FLASK
        // ==========================================

        const response = await fetch(
            "/lesson",
            {

                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({

                    topic: topic.trim()

                })

            }
        );


        console.log(
            "Flask response:",
            response.status
        );


        // ==========================================
        // GET RESPONSE
        // ==========================================

        const data =
            await response.json();


        console.log(
            "AI RESPONSE:",
            data
        );


        // ==========================================
        // CHECK ERROR
        // ==========================================

        if (!response.ok) {

            throw new Error(
                data.error ||
                "AI lesson generation failed."
            );

        }


        if (
            !data.steps ||
            !Array.isArray(data.steps) ||
            data.steps.length === 0
        ) {

            throw new Error(
                "AI did not return any lesson steps."
            );

        }


        // ==========================================
        // SAVE LESSON
        // ==========================================

        currentLesson = data;

        currentStep = 0;

        isPlaying = false;


        // ==========================================
        // DISPLAY LESSON
        // ==========================================

        showLesson(data);


    }

    catch (error) {


        console.error(
            "❌ LESSON ERROR:",
            error
        );


        chatArea.innerHTML = `

            <div class="lesson-error">

                <h2>
                    ❌ Could not create lesson
                </h2>

                <p>
                    ${escapeHTML(
                        error.message
                    )}
                </p>

                <button
                    onclick="newChat()">

                    Try Again

                </button>

            </div>

        `;

    }

}


// =====================================================
// SHOW LESSON PAGE
// =====================================================

function showLesson(lesson) {

    const chatArea =
        document.getElementById("chatArea");


    if (!chatArea) {

        console.error(
            "chatArea not found!"
        );

        return;
    }


    chatArea.innerHTML = `

        <div class="teaching-page">


            <!-- LESSON HEADER -->

            <div class="lesson-header">

                <button
                    class="back-button"
                    onclick="newChat()">

                    ← Back

                </button>


                <div>

                    <h2>
                        ${escapeHTML(
                            lesson.topic
                        )}
                    </h2>

                    <span id="stepNumber">
                        Step 1 of ${lesson.steps.length}
                    </span>

                </div>

            </div>


            <!-- WHITEBOARD -->

            <div class="whiteboard">

                <div id="boardContent">

                </div>

            </div>


            <!-- AI TEACHER -->

            <div class="teacher-box">

                <div class="teacher-icon">
                    👨‍🏫
                </div>


                <div>

                    <b>
                        TeachFlow AI
                    </b>

                    <p id="voiceText">
                    </p>

                </div>

            </div>


            <!-- CONTROLS -->

            <div class="lesson-controls">


                <button
                    onclick="previousStep()">

                    ◀ Previous

                </button>


                <button
                    id="playButton"
                    class="play-button"
                    onclick="togglePlay()">

                    ▶ Play

                </button>


                <button
                    onclick="nextStep()">

                    Next ▶

                </button>


            </div>


            <!-- EXTRA CONTROLS -->

            <div class="lesson-actions">


                <button
                    onclick="repeatStep()">

                    🔄 Explain Again

                </button>


                <button
                    onclick="speakCurrentStep()">

                    🔊 Voice

                </button>


            </div>


        </div>

    `;


    // Show first step

    showStep(0);

}


// =====================================================
// SHOW CURRENT STEP
// =====================================================

function showStep(index) {

    if (!currentLesson) {

        console.error(
            "No lesson available."
        );

        return;
    }


    const steps =
        currentLesson.steps;


    if (
        index < 0 ||
        index >= steps.length
    ) {

        return;
    }


    currentStep = index;


    const step =
        steps[currentStep];


    // ==========================================
    // STEP NUMBER
    // ==========================================

    const stepNumber =
        document.getElementById(
            "stepNumber"
        );


    if (stepNumber) {

        stepNumber.textContent =
            `Step ${currentStep + 1} of ${steps.length}`;

    }


    // ==========================================
    // WHITEBOARD
    // ==========================================

    const board =
        document.getElementById(
            "boardContent"
        );


    if (!board) {

        console.error(
            "Whiteboard not found."
        );

        return;
    }


    board.innerHTML = `

        <h2>
            ${escapeHTML(
                step.title || "Lesson"
            )}
        </h2>

        <div
            id="handwriting"
            class="handwriting">
        </div>

    `;


    // ==========================================
    // ANIMATE HANDWRITING
    // ==========================================

    animateWriting(
        step.handwriting ||
        step.explanation ||
        ""
    );


    // ==========================================
    // TEACHER EXPLANATION
    // ==========================================

    const voiceText =
        document.getElementById(
            "voiceText"
        );


    if (voiceText) {

        voiceText.textContent =
            step.explanation ||
            "";

    }

}


// =====================================================
// HANDWRITING ANIMATION
// =====================================================

function animateWriting(text) {

    const element =
        document.getElementById(
            "handwriting"
        );


    if (!element) return;


    element.textContent = "";


    let index = 0;


    const timer =
        setInterval(

            function () {


                if (
                    index >= text.length
                ) {

                    clearInterval(timer);

                    return;
                }


                element.textContent +=
                    text[index];


                index++;


            },

            35

        );

}


// =====================================================
// NEXT STEP
// =====================================================

function nextStep() {

    if (!currentLesson) return;


    if (
        currentStep <
        currentLesson.steps.length - 1
    ) {

        showStep(
            currentStep + 1
        );

    }

}


// =====================================================
// PREVIOUS STEP
// =====================================================

function previousStep() {

    if (!currentLesson) return;


    if (currentStep > 0) {

        showStep(
            currentStep - 1
        );

    }

}


// =====================================================
// PLAY / PAUSE
// =====================================================

function togglePlay() {

    if (!currentLesson) return;


    if (isPlaying) {

        pauseLesson();

    } else {

        playLesson();

    }

}


// =====================================================
// PLAY LESSON
// =====================================================

function playLesson() {

    if (!currentLesson) return;


    isPlaying = true;


    updatePlayButton();


    playCurrentStep();

}


// =====================================================
// PLAY CURRENT STEP
// =====================================================

function playCurrentStep() {

    if (!isPlaying) return;


    if (!currentLesson) return;


    const step =
        currentLesson.steps[
            currentStep
        ];


    if (!step) {

        pauseLesson();

        return;
    }


    // Show current step

    showStep(currentStep);


    // Speak current explanation

    speakCurrentStep();


    // Duration

    const duration =
        Number(step.duration || 5)
        * 1000;


    playTimer =
        setTimeout(

            function () {


                if (!isPlaying)
                    return;


                if (
                    currentStep <
                    currentLesson.steps.length - 1
                ) {

                    currentStep++;

                    playCurrentStep();

                } else {

                    pauseLesson();

                }


            },

            duration

        );

}


// =====================================================
// PAUSE LESSON
// =====================================================

function pauseLesson() {

    isPlaying = false;


    if (playTimer) {

        clearTimeout(playTimer);

        playTimer = null;

    }


    if (
        "speechSynthesis" in window
    ) {

        window.speechSynthesis.cancel();

    }


    updatePlayButton();

}


// =====================================================
// UPDATE PLAY BUTTON
// =====================================================

function updatePlayButton() {

    const button =
        document.getElementById(
            "playButton"
        );


    if (!button) return;


    if (isPlaying) {

        button.textContent =
            "⏸ Pause";

    } else {

        button.textContent =
            "▶ Play";

    }

}


// =====================================================
// TEXT TO SPEECH
// =====================================================

function speakCurrentStep() {

    if (!currentLesson) return;


    const step =
        currentLesson.steps[
            currentStep
        ];


    if (!step) return;


    if (
        !("speechSynthesis" in window)
    ) {

        console.warn(
            "Speech synthesis is not supported."
        );

        return;

    }


    window.speechSynthesis.cancel();


    const speech =
        new SpeechSynthesisUtterance(
            step.explanation || ""
        );


    speech.rate = 0.9;

    speech.pitch = 1;

    speech.volume = 1;


    window.speechSynthesis.speak(
        speech
    );

}


// =====================================================
// REPEAT STEP
// =====================================================

function repeatStep() {

    if (!currentLesson) return;


    showStep(currentStep);

    speakCurrentStep();

}


// =====================================================
// SEND MESSAGE FROM INPUT
// =====================================================

function sendMessage() {

    console.log(
        "SEND BUTTON CLICKED"
    );


    const input =
        document.getElementById(
            "messageInput"
        );


    if (!input) {

        console.error(
            "messageInput not found!"
        );

        return;

    }


    const message =
        input.value.trim();


    if (!message) {

        return;

    }


    startLesson(message);


    input.value = "";

}


// =====================================================
// ENTER KEY
// =====================================================

function handleKey(event) {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

}


// =====================================================
// NEW CHAT
// =====================================================

function newChat() {

    if (
        "speechSynthesis" in window
    ) {

        window.speechSynthesis.cancel();

    }


    if (playTimer) {

        clearTimeout(playTimer);

        playTimer = null;

    }


    currentLesson = null;

    currentStep = 0;

    isPlaying = false;


    window.location.reload();

}


// =====================================================
// ESCAPE HTML
// =====================================================

function escapeHTML(text) {

    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        String(text);


    return div.innerHTML;

}


// =====================================================
// PAGE LOADED
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        console.log(
            "✅ TeachFlow AI JavaScript is ready!"
        );

    }
);