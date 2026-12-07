import ContactForm from "../components/ContactForm";
import { useEffect, useState, useRef } from "react";
import PracticeExercise from "../components/PracticeExercise";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import "./Practice.css";

const API_URL =
    "https://hello-world-server-q0ic.onrender.com/api/practice";

const SERVER_URL =
    "https://hello-world-server-q0ic.onrender.com";

const imageUrl = (name) =>
    name ? `${SERVER_URL}/${name.replace(/^\/+/, "")}` : "";

const emptyForm = {
    title: "",
    level: "Easy",
    text: "",
    img_name: "",
    notes: ""
};

const Practice = () => {
    const [exercises, setExercises] = useState([]);
    const [level, setLevel] = useState("Easy");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const [selectedExercise, setSelectedExercise] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formMessage, setFormMessage] = useState("");
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [editingId, setEditingId] = useState(null);
    const [deleteMessage, setDeleteMessage] = useState("");
    const [deleteError, setDeleteError] = useState("");
    const [deletingId, setDeletingId] = useState(null);

    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState("");
    const imageInput = useRef(null);

    useEffect(() => {
        if (!image) {
            setPreview("");
            return;
        }

        const url = URL.createObjectURL(image);
        setPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [image]);

    const resetImage = () => {
        setImage(null);

        if (imageInput.current) {
            imageInput.current.value = "";
        }
    };

    const handleImageChange = (event) => {
        setImage(event.target.files[0] || null);
        setFormError("");
        setFormMessage("");
    };

    useEffect(() => {
        fetch(API_URL)
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Could not load exercises.");
                }

                return response.json();
            })
            .then((data) => {
                if (!Array.isArray(data)) {
                    throw new Error("Invalid server response.");
                }

                setExercises(data);
                setError("");
            })
            .catch((err) => {
                console.error(err);
                setError("Unable to load practice exercises.");
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!selectedExercise) return;

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setSelectedExercise(null);
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, [selectedExercise]);

    const filteredExercises = exercises.filter(
        (exercise) => exercise.level === level
    );

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));

        setFormError("");
        setFormMessage("");
    };

    const validateForm = () => {
        if (
            form.title.trim().length < 3 ||
            form.title.trim().length > 100
        ) {
            return "Title must be between 3 and 100 characters.";
        }

        if (!["Easy", "Normal", "Hard"].includes(form.level)) {
            return "Please select a valid difficulty.";
        }

        if (form.text.trim().length < 10) {
            return "Practice text must be at least 10 characters.";
        }

        if (!image && !form.img_name) {
            return "Please select a picture.";
        }

        if (
            image &&
            ![
                "image/jpeg",
                "image/png",
                "image/webp",
                "image/gif"
            ].includes(image.type)
        ) {
            return "Please select a JPG, PNG, WEBP or GIF image.";
        }

        if (image && image.size > 5 * 1024 * 1024) {
            return "Picture must be 5 MB or smaller.";
        }

        return "";
    };

    // Open the edit form
    const handleEdit = (exercise) => {
        resetImage();
        setEditingId(exercise._id);

        setForm({
            title: exercise.title,
            level: exercise.level,
            text: exercise.text,
            img_name: exercise.img_name || "",
            notes: (exercise.notes || []).join("\n")
        });

        setFormMessage("");
        setFormError("");
        setDeleteMessage("");
        setDeleteError("");

        document
            .getElementById("practice-form")
            ?.scrollIntoView({ behavior: "smooth" });
    };

    // Cancel editing
    const handleCancel = () => {
        setEditingId(null);
        setForm({ ...emptyForm });
        resetImage();
        setFormMessage("");
        setFormError("");
    };

    // Add or edit an exercise
    const handleSubmit = async (event) => {
        event.preventDefault();

        setFormError("");
        setFormMessage("");

        const validationError = validateForm();

        if (validationError) {
            setFormError(validationError);
            return;
        }

        const exerciseData = new FormData();

        exerciseData.append("title", form.title.trim());
        exerciseData.append("level", form.level);
        exerciseData.append("text", form.text.trim());
        exerciseData.append("img_name", form.img_name.trim());

        exerciseData.append(
            "notes",
            JSON.stringify(
                form.notes
                    .split("\n")
                    .map((note) => note.trim())
                    .filter(Boolean)
            )
        );

        if (image) {
            exerciseData.append("img", image);
        }

        const isEditing = editingId !== null;

        setSubmitting(true);

        try {
            const response = await fetch(
                isEditing
                    ? `${API_URL}/${editingId}`
                    : API_URL,
                {
                    method: isEditing ? "PUT" : "POST",
                    body: exerciseData
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not save exercise."
                );
            }

            if (isEditing) {
                setExercises((previous) =>
                    previous.map((exercise) =>
                        exercise._id === editingId
                            ? result.exercise
                            : exercise
                    )
                );

                setSelectedExercise((previous) =>
                    previous?._id === editingId
                        ? result.exercise
                        : previous
                );

                setFormMessage(
                    "Practice exercise updated successfully!"
                );

            } else {
                setExercises((previous) => [
                    ...previous,
                    result.exercise
                ]);

                setFormMessage(
                    "Practice exercise added successfully!"
                );
            }

            setLevel(result.exercise.level);
            setEditingId(null);
            setForm({ ...emptyForm });
            resetImage();

        } catch (err) {
            setFormError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete an exercise
    const handleDelete = async (exercise) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${exercise.title}"?`
        );

        if (!confirmed) return;

        setDeleteMessage("");
        setDeleteError("");
        setDeletingId(exercise._id);

        try {
            const response = await fetch(
                `${API_URL}/${exercise._id}`,
                {
                    method: "DELETE"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not delete exercise."
                );
            }

            setExercises((previous) =>
                previous.filter(
                    (item) => item._id !== exercise._id
                )
            );

            setSelectedExercise((previous) =>
                previous?._id === exercise._id
                    ? null
                    : previous
            );

            if (editingId === exercise._id) {
                handleCancel();
            }

            setDeleteMessage(
                "Practice exercise deleted successfully!"
            );

        } catch (err) {
            setDeleteError(err.message);
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <main className="practice-page">
            <h1 className="page-title">
                PRACTICE YOUR NOTE-TAKING
            </h1>

            <section className="practice-intro">
                <h2>Take notes as quickly as possible!</h2>

                <p>
                    Try to write down the important information
                    without writing every single word.
                    Start with easy and work your way up.
                </p>

                <p>
                    <span
                        className="practice-help"
                        data-tooltip-id="practice-tip"
                        data-tooltip-content="Focus on names, numbers, dates, and important details instead of writing every word."
                        tabIndex={0}
                    >
                        Need a note-taking tip? ⓘ
                    </span>
                </p>

                <Tooltip id="practice-tip" />
            </section>

            <div className="level-buttons">
                {["Easy", "Normal", "Hard"].map((option) => (
                    <button
                        key={option}
                        className={level === option ? "active" : ""}
                        onClick={() => setLevel(option)}
                    >
                        {option}
                    </button>
                ))}
            </div>

            {deleteMessage && (
                <p className="practice-success" role="status">
                    {deleteMessage}
                </p>
            )}

            {deleteError && (
                <p className="error-message" role="alert">
                    {deleteError}
                </p>
            )}

            <div id="practice-list" className="practice-grid">

                {loading && <p>Loading practice exercises...</p>}

                {error && (
                    <p className="error-message">{error}</p>
                )}

                {!loading && !error &&
                    filteredExercises.length === 0 && (
                        <p>No exercises available for this level.</p>
                    )}

                {!loading && !error &&
                    filteredExercises.map((exercise) => (
                        <div
                            key={exercise._id}
                            className="practice-clickable-card"
                        >
                            <button
                                type="button"
                                className="practice-card-open"
                                onClick={() =>
                                    setSelectedExercise(exercise)
                                }
                                aria-label={`View details for ${exercise.title}`}
                            >
                                View Details: {exercise.title}
                            </button>

                            <PracticeExercise exercise={exercise} />

                            <div className="practice-card-actions">
                                <button
                                    type="button"
                                    className="practice-edit-button"
                                    disabled={
                                        submitting || deletingId !== null
                                    }
                                    onClick={() => handleEdit(exercise)}
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    className="practice-delete-button"
                                    disabled={
                                        submitting || deletingId !== null
                                    }
                                    onClick={() => handleDelete(exercise)}
                                >
                                    {deletingId === exercise._id
                                        ? "Deleting..."
                                        : "Delete"}
                                </button>
                            </div>
                        </div>
                    ))}
            </div>

            <section
                id="practice-form"
                className="practice-add-section"
            >
                <h2>
                    {editingId !== null
                        ? "Edit Practice Exercise"
                        : "Add a New Practice Exercise"}
                </h2>

                <p>
                    {editingId !== null
                        ? "Update the information for this exercise."
                        : "Create your own note-taking challenge and share it with other learners!"}
                </p>

                <form
                    className="practice-add-form"
                    onSubmit={handleSubmit}
                >
                    <label htmlFor="exercise-title">
                        Exercise Title
                    </label>

                    <input
                        id="exercise-title"
                        name="title"
                        type="text"
                        value={form.title}
                        onChange={handleChange}
                        placeholder="Example: Doctor Appointment"
                        minLength={3}
                        maxLength={100}
                        required
                    />

                    <label htmlFor="exercise-level">
                        Difficulty Level
                    </label>

                    <select
                        id="exercise-level"
                        name="level"
                        value={form.level}
                        onChange={handleChange}
                    >
                        <option value="Easy">Easy</option>
                        <option value="Normal">Normal</option>
                        <option value="Hard">Hard</option>
                    </select>

                    <label htmlFor="exercise-text">
                        Practice Text
                    </label>

                    <textarea
                        id="exercise-text"
                        name="text"
                        value={form.text}
                        onChange={handleChange}
                        placeholder="Enter the information students should practice taking notes on..."
                        rows={5}
                        minLength={10}
                        required
                    />

                    <label htmlFor="exercise-image">
                        {editingId !== null
                            ? "Replace Picture (Optional)"
                            : "Upload Picture"}
                    </label>

                    <input
                        id="exercise-image"
                        name="img"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        ref={imageInput}
                        onChange={handleImageChange}
                        required={!form.img_name}
                    />

                    {(preview || form.img_name) && (
                        <img
                            src={preview || imageUrl(form.img_name)}
                            alt="Exercise preview"
                            style={{
                                maxWidth: "300px",
                                width: "100%",
                                height: "auto"
                            }}
                        />
                    )}

                    <label htmlFor="exercise-notes">
                        Important Notes (Optional)
                    </label>

                    <textarea
                        id="exercise-notes"
                        name="notes"
                        value={form.notes}
                        onChange={handleChange}
                        placeholder={
                            "Enter one note per line\nExample: Appointment at 9:30 AM"
                        }
                        rows={4}
                    />

                    {formError && (
                        <p className="error-message" role="alert">
                            {formError}
                        </p>
                    )}

                    {formMessage && (
                        <p className="practice-success" role="status">
                            {formMessage}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="practice-submit-button"
                        disabled={
                            submitting || deletingId !== null
                        }
                    >
                        {submitting
                            ? "Saving Exercise..."
                            : editingId !== null
                            ? "Save Changes"
                            : "Add Practice Exercise"}
                    </button>

                    {editingId !== null && (
                        <button
                            type="button"
                            className="practice-cancel-button"
                            onClick={handleCancel}
                            disabled={submitting}
                        >
                            Cancel Edit
                        </button>
                    )}
                </form>
            </section>

            {selectedExercise && (
                <div
                    className="practice-modal-overlay"
                    onClick={() => setSelectedExercise(null)}
                >
                    <section
                        className="practice-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="practice-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            className="practice-modal-close"
                            onClick={() => setSelectedExercise(null)}
                            aria-label="Close details"
                        >
                            ×
                        </button>

                        <h2 id="practice-modal-title">
                            {selectedExercise.title}
                        </h2>

                        <span className="practice-level-label">
                            {selectedExercise.level}
                        </span>

                        {selectedExercise.img_name && (
                            <img
                                src={imageUrl(selectedExercise.img_name)}
                                alt={selectedExercise.title}
                                style={{
                                    maxWidth: "300px",
                                    width: "100%",
                                    height: "auto"
                                }}
                            />
                        )}

                        <p>{selectedExercise.text}</p>

                        {selectedExercise.notes?.length > 0 && (
                            <>
                                <h3>Important Notes</h3>

                                <ul>
                                    {selectedExercise.notes.map(
                                        (note, index) => (
                                            <li key={index}>
                                                {note}
                                            </li>
                                        )
                                    )}
                                </ul>
                            </>
                        )}
                    </section>
                </div>
            )}

            <ContactForm />
        </main>
    );
};

export default Practice;