import React from "react";
import { Info } from "lucide-react";

export function DemoDataNotice() {
  return (
    <div className="demo-banner">
      <Info size={16} className="text-blue-600 flex-shrink-0" />
      <span>
        <strong>Classroom demo</strong> — policies, resource inventory and priority data are synthetic/configurable, not official campus data.
      </span>
    </div>
  );
}
