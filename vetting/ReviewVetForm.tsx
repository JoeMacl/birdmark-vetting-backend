"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { IDropdownOption } from "../libraries/types";

// Dynamically import the map component to avoid SSR issues
const LocationMap = dynamic(() => import("./LocationMap"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
      <div className="text-lg text-gray-600">Loading map...</div>
    </div>
  ),
});

interface Record {
  ID: number;
  speciesName: string;
  btoCode: string;
  image1: string;
  image2?: string | null;
  image3?: string | null;
  remarks: string | null;
  recordDate: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

interface ReviewVetFormProps {
  currentRecord: Record | null;
  onSubmitted?: () => void;
}

/* helpers for certainty + decision mapping  */
// Map slider values (0-100) to 1-4 scale for database storage
function mapSliderToCertainty(v: number): number {
  if (v < 25) return 1; // very_uncertain
  if (v < 50) return 2; // uncertain
  if (v < 75) return 3; // certain
  return 4; // very_certain
}

// Get text label for display (user still sees text)
function getCertaintyLabel(v: number): string {
  if (v < 25) return "Very uncertain";
  if (v < 50) return "Uncertain";
  if (v < 75) return "Certain";
  return "Very certain";
}

type FieldDecision<T> = {
  original: T | null;
  proposed: T | null;
  certainty: number | null;
  status: "agree" | "disagree" | "skip";
};
function deriveStatus<T>(
  original: T | null,
  proposed: T | null
): FieldDecision<T>["status"] {
  const norm = (x: any) =>
    x === undefined || x === null || (typeof x === "string" && x.trim() === "")
      ? null
      : x;
  const o = norm(original);
  const p = norm(proposed);
  if (p === null) return "skip";
  return JSON.stringify(o) === JSON.stringify(p) ? "agree" : "disagree";
}

export default function ReviewVetForm({
  currentRecord,
  onSubmitted,
}: ReviewVetFormProps) {
  const [species, setSpecies] = useState(currentRecord?.speciesName || "");
  const [speciesCertainty, setSpeciesCertainty] = useState(50); // 0-100 slider
  const [btoCode, setBtoCode] = useState(currentRecord?.btoCode || "");
  const [btoCodeCertainty, setBtoCodeCertainty] = useState(50); // 0-100 slider
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [speciesOptions, setSpeciesOptions] = useState<IDropdownOption[]>([]);
  const [loadingSpecies, setLoadingSpecies] = useState(true);
  const [autoAdvanceTimeout, setAutoAdvanceTimeout] =
    useState<NodeJS.Timeout | null>(null);

  /* fetch species options on component mount */
  useEffect(() => {
    const fetchSpeciesOptions = async () => {
      try {
        setLoadingSpecies(true);
        const response = await fetch("/api/species");
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const options = await response.json();
        setSpeciesOptions(options);
      } catch (error) {
        console.error("Failed to fetch species options:", error);
      } finally {
        setLoadingSpecies(false);
      }
    };

    fetchSpeciesOptions();
  }, []);

  /* rehydrate controlled inputs whenever the record changes */
  useEffect(() => {
    if (!currentRecord) {
      return;
    }
    setSpecies(currentRecord.speciesName || "");
    setBtoCode(currentRecord.btoCode || "");
    setSpeciesCertainty(50);
    setBtoCodeCertainty(50);
  }, [currentRecord?.ID]);

  /* ensure species is selected when both options are loaded and record is available */
  useEffect(() => {
    // Only set the species if it's currently empty or matches the original
    // This prevents overriding user selections
    if (
      currentRecord?.speciesName &&
      (species === "" || species === currentRecord.speciesName)
    ) {
      if (speciesOptions.length > 0) {
        // Find the matching species option and set it
        const matchingOption = speciesOptions.find(
          (option) => option.label === currentRecord.speciesName
        );
        if (matchingOption) {
          setSpecies(matchingOption.label);
        } else {
          // If exact match not found, set the original value anyway
          setSpecies(currentRecord.speciesName);
        }
      } else {
        // If no options are loaded, just use the original species name
        setSpecies(currentRecord.speciesName);
      }
    } else {
    }
  }, [currentRecord?.speciesName || "", speciesOptions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Determine if species was changed (implicit disagreement)
    const speciesChanged = species !== currentRecord?.speciesName;

    const payload = {
      recordId: currentRecord?.ID,
      species: species,
      speciesCertainty: speciesCertainty,
      btoCode: btoCode,
      btoCodeCertainty: btoCodeCertainty,
      speciesChanged: speciesChanged, // Implicit disagreement if changed
      originalSpecies: currentRecord?.speciesName,
    };

    // TODO: Implement actual submission logic
    // await submitVettingData(payload);

    /* detailed payload */
    if (!currentRecord?.ID) return;

    const originalSpecies = currentRecord.speciesName ?? null;
    const originalBto = currentRecord.btoCode ?? null;
    const originalLoc =
      currentRecord.latitude != null && currentRecord.longitude != null
        ? { lat: currentRecord.latitude!, lng: currentRecord.longitude! }
        : null;

    const proposedSpecies = species ?? null;
    const proposedBto = btoCode ?? null;
    const proposedLoc = originalLoc;

    const detailedPayload: {
      recordId: number;
      species: FieldDecision<string>;
      btoCode: FieldDecision<string>;
      location: FieldDecision<{ lat: number; lng: number }>;
      remarks: string | null;
    } = {
      recordId: currentRecord.ID,
      species: {
        original: originalSpecies,
        proposed: proposedSpecies,
        certainty: mapSliderToCertainty(speciesCertainty),
        status: deriveStatus(originalSpecies, proposedSpecies),
      },
      btoCode: {
        original: originalBto,
        proposed: proposedBto,
        certainty: mapSliderToCertainty(btoCodeCertainty),
        status: deriveStatus(originalBto, proposedBto),
      },
      location: {
        original: originalLoc,
        proposed: proposedLoc,
        certainty: null,
        status: deriveStatus(originalLoc, proposedLoc),
      },
      remarks: currentRecord.remarks ?? null,
    };

    try {
      const res = await fetch("/api/submit-vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(detailedPayload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Submit failed:", res.status, errorText);
        throw new Error(`Submit failed: ${res.status}`);
      }

      await res.json();
      setShowSuccessModal(true); // Show success modal

      // Delay the onSubmitted callback to allow modal to show
      const timeout = setTimeout(() => {
        onSubmitted?.(); // optional auto-advance
        // Scroll to top when auto-advancing
        window.scrollTo({ top: 800, behavior: "smooth" });
      }, 3000);
      setAutoAdvanceTimeout(timeout);
    } catch (err) {
      console.error("Submit error:", err);
    }
  };

  const handleReportIssue = async () => {
    try {
      if (!currentRecord?.ID) return;

      const res = await fetch("/api/report-issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordId: currentRecord.ID,
          message: reportMessage || null,
          context: {
              species: species || null,
              btoCode: btoCode || null,
              originalSpecies: currentRecord.speciesName ?? null,
              originalBtoCode: currentRecord.btoCode ?? null,
            },
          reporterUserId: null,
        }),
      });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Report failed: ${res.status} ${t}`);
    }

      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      setShowReportDialog(false);
      setReportMessage("");
    } catch (error) {
      console.error("Failed to submit report:", error);
    }
  };


  return (
    <div className="border p-6 rounded shadow-md relative">
      {/* Report Issue Button - Top Right */}
      <button
        type="button"
        onClick={() => setShowReportDialog(true)}
        className="absolute top-4 right-4 text-sm text-red-600 hover:text-red-800 underline font-medium"
      >
        Flag this record
      </button>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Species and Confidence - Inline on desktop, stacked on mobile */}

        {/* Record Date - Read-only */}
        <div>
          <label
            style={{
              fontWeight: "bold",
              fontSize: "22px",
              color: "#2CA3D5",
              marginRight: "40px",
              minWidth: "180px",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            Record Date
          </label>
          <div>
            <span className="text-large ">
              {currentRecord?.recordDate
                ? new Date(currentRecord.recordDate).toLocaleDateString()
                : "No date available"}
            </span>
          </div>
        </div>

        {/* Remarks - Read-only */}
        <div>
          <label
            style={{
              fontWeight: "bold",
              fontSize: "22px",
              color: "#2CA3D5",
              marginRight: "40px",
              minWidth: "180px",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            Remarks
          </label>
          <div>
            <p className="text-large font-mono break-words">
              {currentRecord?.remarks || "No remarks available"}
            </p>
          </div>
        </div>
        {/* Instructions */}
        <div>
          <label
            style={{
              fontWeight: "bold",
              fontSize: "22px",
              color: "#2CA3D5",
              marginRight: "40px",
              minWidth: "180px",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            Instructions
          </label>
          <p className="text-large leading-relaxed">
            These details are pre-filled from the observer’s data. If anything
            looks incorrect, make your changes and indicate how certain you are
            about your entry.
          </p>
        </div>
        {/* Species Field */}
        <div>
          <label
            htmlFor="species"
            style={{
              fontWeight: "bold",
              fontSize: "22px",
              color: "#2CA3D5",
              marginRight: "40px",
              minWidth: "180px",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            Species Name
          </label>
          <div className="relative">
            <select
              id="species"
              name="species"
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-bm_blue focus:border-transparent"
              disabled={loadingSpecies}
              aria-describedby="species-help"
            >
              <option value="">
                {loadingSpecies ? "Loading species..." : "Select a species"}
              </option>
              {speciesOptions.map((option, index) => (
                <option key={`${option.value}-${index}`} value={option.label}>
                  {option.label} {option.subLabel}
                </option>
              ))}
              {/* Add the current record species as an option if it's not in the list */}
              {currentRecord?.speciesName &&
                !speciesOptions.some(
                  (option) => option.label === currentRecord.speciesName
                ) && (
                  <option value={currentRecord.speciesName}>
                    {currentRecord.speciesName} (Original)
                  </option>
                )}
            </select>
            <button
              type="button"
              onClick={() => setSpecies(currentRecord?.speciesName || "")}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="Reset to original value"
              aria-label="Reset species to original value"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>

          {/* Species Certainty Slider */}
          <div className="mt-3">
            <label
              className={`block text-large font-medium mb-1 ${
                speciesCertainty >= 50 ? "text-green-600" : "text-gray-600"
              }`}
            >
              {getCertaintyLabel(speciesCertainty)}
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={speciesCertainty}
              onChange={(e) => setSpeciesCertainty(Number(e.target.value))}
              className="w-3/5 h-4 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
            />
          </div>
        </div>
        {/* BTO Code Field */}
        <div>
          <label
            htmlFor="btoCode"
            style={{
              fontWeight: "bold",
              fontSize: "22px",
              color: "#2CA3D5",
              marginRight: "40px",
              minWidth: "180px",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            BTO Code
          </label>
          <div className="relative">
            <input
              type="text"
              id="btoCode"
              name="btoCode"
              value={btoCode}
              onChange={(e) => setBtoCode(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-bm_blue focus:border-transparent"
              placeholder="Enter BTO code"
              aria-describedby="btoCode-help"
            />
            <button
              type="button"
              onClick={() => setBtoCode(currentRecord?.btoCode || "")}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="Reset to original value"
              aria-label="Reset BTO code to original value"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>

          {/* BTO Code Certainty Slider */}
          <div className="mt-3">
            <label
              className={`block text-large font-medium mb-1 ${
                btoCodeCertainty >= 50 ? "text-green-600" : "text-gray-600"
              }`}
            >
              {getCertaintyLabel(btoCodeCertainty)}
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={btoCodeCertainty}
              onChange={(e) => setBtoCodeCertainty(Number(e.target.value))}
              className="w-3/5 h-4 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
            />
          </div>
        </div>

        {/* Location Map */}
        <div>
          <label
            style={{
              fontWeight: "bold",
              fontSize: "22px",
              color: "#2CA3D5",
              marginRight: "40px",
              minWidth: "180px",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            Location Map
          </label>
          {currentRecord &&
          currentRecord.latitude != null &&
          currentRecord.longitude != null ? (
            <LocationMap
              locationData={[
                {
                  id: currentRecord.ID,
                  speciesName: currentRecord.speciesName || "Unknown Species",
                  btoCode: currentRecord.btoCode || "Unknown BTO Code",
                  locationName: "Current Record Location",
                  latitude: currentRecord.latitude,
                  longitude: currentRecord.longitude,
                  recordDate:
                    currentRecord.recordDate || new Date().toISOString(),
                  remarks: currentRecord.remarks || undefined,
                },
              ]}
              height="300px"
              width="100%"
            />
          ) : (
            <div className="text-center py-8 text-gray-500 bg-gray-50 border border-gray-200 rounded-md">
              No location data available for this record
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-center pt-4">
          <button
            type="submit"
            className="bg-bm_blue text-white px-8 py-3 rounded-lg font-medium hover:bg-bm_blue_disabled transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-bm_blue focus:ring-offset-2"
          >
            Submit
          </button>
        </div>
      </form>

      {/* Report Issue Dialog */}
      {showReportDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Report Issue</h3>
            <textarea
              value={reportMessage}
              onChange={(e) => setReportMessage(e.target.value)}
              placeholder="Describe the issue (optional)..."
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-bm_blue focus:border-transparent resize-vertical"
              rows={4}
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowReportDialog(false);
                  setReportMessage("");
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReportIssue}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {showToast && (
        <div className="fixed bottom-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>Report submitted.</span>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>
            <h3 className="text-xl font-semibold text-center mb-2 text-gray-900">
              Success!
            </h3>
            <p className="text-gray-600 text-center mb-6">
              Your vetting submission has been successfully recorded.
            </p>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  // Clear the auto-advance timeout to prevent double advancement
                  if (autoAdvanceTimeout) {
                    clearTimeout(autoAdvanceTimeout);
                    setAutoAdvanceTimeout(null);
                  }
                  // Immediately go to next record
                  onSubmitted?.();
                  // Scroll to top of the form
                  window.scrollTo({ top: 800, behavior: "smooth" });
                }}
                className="bg-bm_blue text-white px-6 py-2 rounded-md hover:bg-bm_blue_disabled transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-bm_blue focus:ring-offset-2"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
