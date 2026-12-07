import { useState } from "react";

const SERVER_URL =
    "https://hello-world-server-q0ic.onrender.com";

const PracticeExercise = ({ exercise }) => {
    const [showNotes, setShowNotes] = useState(false);

    const imageUrl = exercise.img_name
        ? exercise.img_name.startsWith("uploads/")
            ? SERVER_URL + "/" + exercise.img_name
            : process.env.PUBLIC_URL + "/" + exercise.img_name
        : process.env.PUBLIC_URL + "/images/notetake.png";

    return (
        <section className="practice-level">
            <h2>{exercise.level} - {exercise.title}</h2>

            <img
                className="practice-image"
                src={imageUrl}
                alt="Note-taking example"
                onError={(event) => {
                    event.currentTarget.onerror = null;

                    const fallback =
                        process.env.PUBLIC_URL + "/images/notetake.png";

                    if (!event.currentTarget.src.endsWith(fallback)) {
                        event.currentTarget.src = fallback;
                    }
                }}
            />

            <p className="practice-text">
                {exercise.text}
            </p>

            <button
                className="notes-button"
                type="button"
                onClick={() => setShowNotes(!showNotes)}
                aria-expanded={showNotes}
            >
                {showNotes ? "Hide Important Notes" : "Show Important Notes"}
            </button>

            {showNotes && (
                <div className="answer">
                    <h3>Important Notes</h3>

                    <ul>
                        {(exercise.notes || []).map((note, index) => (
                            <li key={index}>{note}</li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
};

export default PracticeExercise;