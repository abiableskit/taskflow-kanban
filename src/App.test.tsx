import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

const column = (name: string) => screen.getByRole("region", { name: new RegExp(`^${name}`) });

beforeEach(() => localStorage.clear());

it("renders the sample board with progress", () => {
  render(<App />);
  expect(screen.getAllByRole("region")).toHaveLength(4);
  expect(screen.getByText("2 of 8 tasks done")).toBeInTheDocument();
});

it("creates a task through the dialog", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Add task to Review" }));

  const dialog = screen.getByRole("dialog", { name: "New task" });
  await user.click(within(dialog).getByRole("button", { name: "Create task" }));
  expect(within(dialog).getByText("Give the task a title")).toBeInTheDocument();

  await user.type(within(dialog).getByLabelText("Title"), "Ship v1");
  await user.type(within(dialog).getByLabelText(/Labels/), "Release, release, launch");
  await user.selectOptions(within(dialog).getByLabelText("Priority"), "high");
  await user.click(within(dialog).getByRole("button", { name: "Create task" }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  const card = within(column("Review")).getByRole("article", { name: "Ship v1, high priority" });
  expect(within(card).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["release", "launch"]);
});

it("edits a task and closes the dialog with Escape", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("article", { name: /Dark mode/ }));
  const title = screen.getByLabelText("Title");
  await user.clear(title);
  await user.type(title, "Dark mode toggle");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("article", { name: /Dark mode toggle/ })).toBeInTheDocument();

  await user.click(screen.getByRole("article", { name: /Dark mode toggle/ }));
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("filters by search text and priority", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByRole("searchbox", { name: "Search tasks" }), "ux");
  expect(screen.getAllByRole("article")).toHaveLength(3); // cards labelled "ux"
  await user.selectOptions(screen.getByLabelText("Filter by priority"), "high");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(within(column("To do")).getByText("No matching tasks")).toBeInTheDocument();
});

it("moves cards with the keyboard", async () => {
  const user = userEvent.setup();
  render(<App />);
  const card = screen.getByRole("article", { name: /Write project README/ });
  card.focus();
  await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
  expect(within(column("In progress")).getByRole("article", { name: /Write project README/ })).toBeInTheDocument();
  expect(screen.getByText(/Moved "Write project README" to In progress/)).toBeInTheDocument();
});

it("deletes a task and undoes it", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("article", { name: /Write reducer tests/ }));
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(screen.queryByRole("article", { name: /Write reducer tests/ })).not.toBeInTheDocument();

  await user.click(within(screen.getByRole("status")).getByRole("button", { name: "Undo" }));
  expect(within(column("In progress")).getByRole("article", { name: /Write reducer tests/ })).toBeInTheDocument();
});

it("persists the board across reloads", async () => {
  const user = userEvent.setup();
  const { unmount } = render(<App />);
  await user.click(screen.getByRole("button", { name: "+ New task" }));
  await user.type(screen.getByLabelText("Title"), "Remember me");
  await user.click(screen.getByRole("button", { name: "Create task" }));
  unmount();

  render(<App />);
  expect(screen.getByRole("article", { name: /Remember me/ })).toBeInTheDocument();
});

it("toggles the theme", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: /Switch to dark mode/ }));
  expect(document.documentElement.dataset.theme).toBe("dark");
});
