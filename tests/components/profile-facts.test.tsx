import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ProfileSection } from "@/components/overall/profile-section";

/**
 * The profile's labels while a role is current (DEC-072). Every published role
 * has ended, so the real content, which overall-page.test.tsx renders, never
 * shows them. What is mocked is the content, not the selectors.
 */
vi.mock("@/content/experience", async (importOriginal) => {
  const { experience } = await importOriginal<{ experience: Record<string, unknown>[] }>();
  const [latest, ...earlier] = experience;

  return { experience: [{ ...latest, isCurrent: true, endDate: undefined }, ...earlier] };
});

it("calls both the role and the employer current while the latest role is", () => {
  render(<ProfileSection />);

  expect(screen.getByText("Current role")).toBeVisible();
  expect(screen.getByText("Current employer")).toBeVisible();
  expect(screen.queryByText(/^most recent/i)).toBeNull();
});
