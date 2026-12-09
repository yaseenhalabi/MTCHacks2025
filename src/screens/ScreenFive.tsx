import { EVENT } from "../config/event";
import { useEffect, useState } from "react";
import { useViewport } from "../hooks/useViewport";
import { faqs } from "../data/faq";

export default function ScreenFive() {
  const { width } = useViewport();
  const isMobile = width <= 768;
  const [expandedIndex, setExpandedIndex] = useState(0);

  useEffect(() => {
    if (isMobile) {
      setExpandedIndex(0);
    }
  }, [isMobile]);

  const handleToggle = (index: number) => {
    if (!isMobile) return;
    setExpandedIndex((current) => (current === index ? -1 : index));
  };

  return (
    <section id="faq" className="screen">
      <div className="screen-content faq-section">
        <h1>FAQ</h1>
        <p className="faq-intro">Key details to help you plan for {EVENT.fullName}.</p>
        <div className="faq-grid">
          {faqs.map(({ question, answer }, index) => {
            if (isMobile) {
              const isOpen = expandedIndex === index;
              return (
                <article
                  className={`faq-item faq-item--mobile${
                    isOpen ? " faq-item--open" : ""
                  }`}
                  key={question}
                >
                  <button
                    type="button"
                    className="faq-question"
                    onClick={() => handleToggle(index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                  >
                    <span>{question}</span>
                    <span className="faq-indicator" aria-hidden="true">
                      {isOpen ? "-" : "+"}
                    </span>
                  </button>
                  <p
                    id={`faq-answer-${index}`}
                    className="faq-answer"
                    aria-hidden={!isOpen}
                  >
                    {answer}
                  </p>
                </article>
              );
            }

            return (
              <article className="faq-item" key={question}>
                <h2>{question}</h2>
                <p>{answer}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
