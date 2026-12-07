/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

// Strong, Bold White Energy Messaging Icon (Bottom Nav ke liye)
export const StrongWhiteEnergyMessageIcon: React.FC<{ active?: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="#FFFFFF"
    strokeWidth={active ? "2.6" : "2.2"}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-6 h-6 drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]"
  >
    {/* Strong Round Chat Bubble */}
    <path d="M12 3C6.48 3 2 6.92 2 11.75c0 2.75 1.45 5.2 3.74 6.82L4.8 21.5l3.55-1.65c1.15.32 2.38.5 3.65.5 5.52 0 10-3.92 10-8.75S17.52 3 12 3z" />
    {/* Bold Energy Bolt Inside */}
    <polygon
      points="13 6.8 8.8 12.2 12 12.2 11 16.8 15.2 11.4 12 11.4 13 6.8"
      fill="#FFFFFF"
      stroke="none"
    />
  </svg>
);
