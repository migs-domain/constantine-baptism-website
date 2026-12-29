import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Countdown, calculateTimeLeft } from "@/components/Countdown";
import { EnvelopeReveal } from "@/components/EnvelopeReveal";
import { EventDetailsSection } from "@/components/EventDetailsSection";
import { RsvpSection } from "@/components/RsvpSection";
import { apiClient } from "@/lib/api";
import { SITE_CONFIG } from "@/config/site";

describe("Countdown", () => {
  it("calculates future time left accurately", () => {
    const now = new Date("2026-06-19T10:00:00Z").getTime();
    const result = calculateTimeLeft("2026-06-20T10:00:00Z", now);
    expect(result.passed).toBe(false);
    expect(result.days).toBe(1);
    expect(result.hours).toBe(0);
  });

  it("hides countdown once event date has passed", () => {
    const { container } = render(<Countdown targetIso="2020-01-01T00:00:00Z" />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByTestId("celebration-banner")).not.toBeInTheDocument();
  });
});

describe("EnvelopeReveal", () => {
  it("opens the invitation when clicked", () => {
    const onOpened = vi.fn();
    render(<EnvelopeReveal onOpened={onOpened} />);
    const btn = screen.getByRole("button", { name: /Open Invitation/i });
    fireEvent.click(btn);
    expect(onOpened).toHaveBeenCalledTimes(1);
  });
});

describe("EventDetailsSection", () => {
  it("renders ceremony, reception, timeline, godparents, QR codes, and no dress code", () => {
    render(<EventDetailsSection />);
    expect(screen.getAllByText(SITE_CONFIG.ceremony.venue).length).toBeGreaterThan(0);
    expect(screen.getAllByText(SITE_CONFIG.reception.venue).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Open in Google Maps/i)).toHaveLength(2);
    expect(screen.getByText(/Ninongs \(Godfathers\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Ninangs \(Godmothers\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/dress code/i)).not.toBeInTheDocument();
  });
});

describe("RsvpSection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("validates companion names when attendee count > 1", async () => {
    render(<RsvpSection />);
    fireEvent.change(screen.getByLabelText(/Guest Name/i), {
      target: { value: "Maria Santos" },
    });
    fireEvent.change(screen.getByLabelText(/Number of Attendees/i), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Confirm RSVP/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/companions/i);
  });

  it("submits valid RSVP successfully", async () => {
    const spy = vi.spyOn(apiClient, "submitRsvp").mockResolvedValue({
      rsvp: {
        rsvpId: "rsvp-1",
        guestName: "Maria Santos",
        attendanceStatus: "ATTENDING",
        attendeeCount: 2,
        companions: ["Juan Santos"],
        createdAt: "2026-05-01T10:00:00Z",
        updatedAt: "2026-05-01T10:00:00Z",
      },
    });

    render(<RsvpSection />);
    fireEvent.change(screen.getByLabelText(/Guest Name/i), {
      target: { value: "Maria Santos" },
    });
    fireEvent.change(screen.getByLabelText(/Number of Attendees/i), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/Names of Companions/i), {
      target: { value: "Juan Santos" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Confirm RSVP/i }));

    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("status")).toHaveTextContent(
      /Thank you, Maria Santos/i
    );
  });
});
