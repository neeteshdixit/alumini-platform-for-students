import React, { useState, useEffect } from "react";
import AddExperienceModal from "./AddExperienceModal";

export default function ExperienceSection({ userId, readOnly = false }) {
  const [experiences, setExperiences] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchExperiences = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/profile/${userId}/experience`);
      const data = await res.json();
      if (res.ok && data.success) {
        setExperiences(data.data || []);
      }
    } catch (err) {
      console.error("Could not fetch experiences:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchExperiences();
    }
  }, [userId]);

  const handleDelete = async (expId) => {
    if (!window.confirm("Are you sure you want to delete this experience?")) return;

    try {
      const res = await fetch(`http://localhost:8080/api/profile/${userId}/experience/${expId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setExperiences(experiences.filter((e) => e.id !== expId));
      }
    } catch (err) {
      alert("Failed to delete experience.");
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        
        {/* Header with Add Button */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Work & Internship Experience
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Highlight your professional journey, companies, and roles.
            </p>
          </div>

          {!readOnly && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs transition-all cursor-pointer shadow-2xs"
            >
              <span>➕</span>
              <span>Add Experience</span>
            </button>
          )}
        </div>

        {/* Experience List */}
        <div className="mt-6 space-y-6">
          {isLoading ? (
            <p className="text-sm text-slate-400 py-4 text-center">Loading experiences...</p>
          ) : experiences.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <span className="text-3xl block mb-2">💼</span>
              <p className="text-sm font-semibold text-slate-700">No work experiences added yet.</p>
              <p className="text-xs text-slate-400 mt-1">
                Add internships, full-time jobs, or freelance projects to showcase your credibility.
              </p>
              {!readOnly && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                >
                  + Add Your First Role
                </button>
              )}
            </div>
          ) : (
            experiences.map((exp) => (
              <div
                key={exp.id}
                className="flex items-start justify-between p-4 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-xl font-bold flex items-center justify-center shrink-0">
                    🏢
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{exp.title}</h3>
                    <p className="text-sm font-semibold text-blue-700">{exp.company}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {exp.startDate || "N/A"} — {exp.currentlyWorking ? "Present" : exp.endDate || "N/A"}
                      {exp.location ? ` • ${exp.location}` : ""}
                    </p>
                    {exp.description && (
                      <p className="text-xs text-slate-600 mt-2.5 leading-relaxed whitespace-pre-line">
                        {exp.description}
                      </p>
                    )}
                  </div>
                </div>

                {!readOnly && (
                  <button
                    onClick={() => handleDelete(exp.id)}
                    title="Delete experience"
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-all cursor-pointer text-xs"
                  >
                    🗑️
                  </button>
                )}
              </div>
            ))
          )}
        </div>

      </div>

      <AddExperienceModal
        userId={userId}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onExperienceAdded={(newExp) => {
          setExperiences([newExp, ...experiences]);
        }}
      />
    </>
  );
}
