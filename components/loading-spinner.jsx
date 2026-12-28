import React from "react";

export default function LoadingSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="border-primary-700 h-32 w-32 animate-spin rounded-full border-b-2"></div>
    </div>
  );
}
