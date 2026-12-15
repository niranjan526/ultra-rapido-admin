import React from 'react';
import '../styles/mobileFrame.css';

export function MobileFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mobile-stage">
      <div className="mobile-frame" data-testid="mobile-frame">
        <div className="mobile-frame-screen">{children}</div>
      </div>
    </div>
  );
}
