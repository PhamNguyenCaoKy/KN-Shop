import React from 'react'
import './RegisterIllustration.css'

const RegisterIllustration: React.FC = () => {
  return (
    <div className="register-illustration-container">
      {/* Meditating Document */}
      <div className="meditating-document">
        <div className="document-face">
          <div className="eyes">
            <div className="eye left"></div>
            <div className="eye right"></div>
          </div>
          <div className="smile"></div>
        </div>
        <div className="lotus-position"></div>
        <div className="sparkles">
          <div className="sparkle sparkle-1">✨</div>
          <div className="sparkle sparkle-2">✨</div>
          <div className="sparkle sparkle-3">✨</div>
          <div className="sparkle sparkle-4">✨</div>
        </div>
      </div>

      {/* Floating Objects */}
      <div className="floating-objects">
        {/* Desk and Chair */}
        <div className="desk-chair">
          <div className="desk"></div>
          <div className="chair"></div>
        </div>

        {/* Laptop */}
        <div className="laptop">
          <div className="laptop-screen"></div>
          <div className="laptop-keyboard"></div>
        </div>

        {/* Coffee Mug */}
        <div className="coffee-mug">
          <div className="mug-body"></div>
          <div className="mug-handle"></div>
          <div className="coffee-steam">
            <div className="steam steam-1"></div>
            <div className="steam steam-2"></div>
            <div className="steam steam-3"></div>
          </div>
        </div>

        {/* Briefcase */}
        <div className="briefcase">
          <div className="briefcase-body"></div>
          <div className="briefcase-handle"></div>
          <div className="briefcase-lock"></div>
        </div>

        {/* Pens */}
        <div className="pens">
          <div className="pen pen-red"></div>
          <div className="pen pen-blue"></div>
          <div className="pen pen-black"></div>
        </div>

        {/* Ruler */}
        <div className="ruler"></div>

        {/* Lightbulb */}
        <div className="lightbulb">
          <div className="bulb"></div>
          <div className="bulb-glow"></div>
        </div>

        {/* Decorative Elements */}
        <div className="decorative-dots">
          <div className="dot dot-1"></div>
          <div className="dot dot-2"></div>
          <div className="dot dot-3"></div>
          <div className="dot dot-4"></div>
          <div className="dot dot-5"></div>
        </div>

        {/* Ground Line */}
        <div className="ground-line"></div>
      </div>
    </div>
  )
}

export default RegisterIllustration
