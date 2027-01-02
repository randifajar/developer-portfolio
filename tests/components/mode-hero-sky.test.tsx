import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ModeHero, type ModeHeroIntro } from "@/components/layout/mode-hero";
import { SKY_QUERY } from "@/components/layout/mode-sky/captions";
import type { SkyOptions } from "@/components/layout/mode-sky/sky";

/**
 * The hero and the sky behind it (UX3 8.3, 8.6; DEC-105): when the sky may come,
 * what the hero says about it, and how a visitor pauses it.
 *
 * jsdom draws nothing, so the sky itself is stood in for. What it does on a real
 * page is checked in e2e/mode-sky.spec.ts.
 */
const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

const startSky = vi.hoisted(() => vi.fn<(options: SkyOptions) => Promise<unknown>>());
vi.mock("@/components/layout/mode-sky/sky", () => ({ startSky }));

const INTROS: readonly ModeHeroIntro[] = [
  {
    mode: "overall",
    eyebrow: "Software Engineer · Backend & Infrastructure",
    headingLines: ["Randi Fajar", "Wicaksono"],
    action: { label: "Explore the journey", targetId: "profile" },
  },
  {
    mode: "backend",
    eyebrow: "Randi Fajar Wicaksono · Backend",
    headingLines: ["Behind the", "Application."],
    action: { label: "Explore backend work", targetId: "backend-work" },
  },
];

const hero = () => (
  <ModeHero intros={INTROS} actionModes={[]}>
    <p>The page below</p>
  </ModeHero>
);

const sky = { change: vi.fn(), play: vi.fn(), pause: vi.fn(), stop: vi.fn() };
const originalMatchMedia = window.matchMedia;
let room = true;
let lessMotion = false;

const pauseButton = () => screen.findByRole("button", { name: "Pause the moving background" });
const playButton = () => screen.findByRole("button", { name: "Play the moving background" });
/** Longer than the page waits for a quiet moment. */
const aWhile = () => act(() => new Promise((resolve) => setTimeout(resolve, 400)));

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  room = true;
  lessMotion = false;
  navigation.pathname = "/";
  startSky.mockReset().mockResolvedValue(sky);
  for (const part of Object.values(sky)) part.mockReset();
  window.matchMedia = ((query: string) => ({
    matches: query === SKY_QUERY ? room : query.includes("reduced-motion") && lessMotion,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.restoreAllMocks();
});

describe("the sky behind the hero", () => {
  it("is not asked for without a mouse, or without room beside the text", async () => {
    room = false;
    const { container } = render(hero());
    await aWhile();

    expect(startSky).not.toHaveBeenCalled();
    expect(container.querySelector("[data-sky-note]")).toBeNull();
  });

  it("comes with its name, what a mouse can do, and a pause button", async () => {
    render(hero());

    expect(await pauseButton()).toBeVisible();
    expect(startSky).toHaveBeenCalledOnce();
    expect(startSky.mock.calls[0]![0]).toMatchObject({ mode: "overall", still: false });

    // The caption names what only the eye can perceive.
    const caption = screen.getByText(/^The Milky Way, our home galaxy · Drag to turn it/);
    expect(caption).toHaveAttribute("aria-hidden", "true");
  });

  it("pauses, and plays again", async () => {
    const user = userEvent.setup();
    render(hero());

    await user.click(await pauseButton());
    expect(sky.pause).toHaveBeenCalledOnce();
    // Paused, there is nothing to drag or to hold.
    expect(screen.getByText("The Milky Way, our home galaxy")).toBeVisible();

    await user.click(await playButton());
    expect(sky.play).toHaveBeenCalledOnce();
    expect(await pauseButton()).toBeVisible();
  });

  it("stays paused when the visitor comes back to it", async () => {
    const user = userEvent.setup();
    const first = render(hero());
    await user.click(await pauseButton());
    first.unmount();
    expect(sky.stop).toHaveBeenCalledOnce();

    render(hero());

    const button = await playButton();
    expect(startSky.mock.calls[1]![0]).toMatchObject({ still: true });
    await user.click(button);
  });

  it("changes with the mode, and so does its name", async () => {
    const { rerender } = render(hero());
    await pauseButton();

    navigation.pathname = "/backend";
    rerender(hero());

    expect(sky.change).toHaveBeenLastCalledWith("backend");
    expect(screen.getByText(/^Andromeda, about 2\.5 million light-years away/)).toBeVisible();
  });

  it("is one still picture under reduced motion, with nothing to pause (UX3 8.6)", async () => {
    lessMotion = true;
    render(hero());

    expect(await screen.findByText("The Milky Way, our home galaxy")).toBeVisible();
    expect(startSky.mock.calls[0]![0]).toMatchObject({ still: true });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["cannot be drawn", () => startSky.mockResolvedValue(null)],
    ["fails", () => startSky.mockRejectedValue(new Error("no graphics"))],
  ])("leaves the hero as it is when it %s (V3-MOT-006)", async (_what, happens) => {
    happens();
    const { container } = render(hero());
    await aWhile();

    expect(startSky).toHaveBeenCalledOnce();
    expect(container.querySelector("[data-sky-note]")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
  });

  it("keeps its name and loses its button when the computer is too slow for it", async () => {
    render(hero());
    await pauseButton();

    act(() => startSky.mock.calls[0]![0].onGiveUp("still"));

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("The Milky Way, our home galaxy")).toBeVisible();
  });

  it("is stopped when it arrives after the visitor has left", async () => {
    let arrive!: (value: unknown) => void;
    startSky.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    const { unmount } = render(hero());
    await waitFor(() => expect(startSky).toHaveBeenCalledOnce());

    unmount();
    expect(startSky.mock.calls[0]![0].wanted()).toBe(false);
    await act(async () => arrive(sky));

    expect(sky.stop).toHaveBeenCalledOnce();
  });
});
