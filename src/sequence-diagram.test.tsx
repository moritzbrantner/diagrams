import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { SequenceDiagram } from "./sequence-diagram";

describe("SequenceDiagram", () => {
  test("SequenceDiagram handles message and participant actions without selecting disabled items", () => {
    const onMessageActionSelect = vi.fn();
    const onMessageSelect = vi.fn();
    const onParticipantActionSelect = vi.fn();
    const onParticipantSelect = vi.fn();

    render(
      <SequenceDiagram
        participants={[
          { id: "client", label: "Client" },
          { id: "api", label: "API" },
        ]}
        messages={[{ id: "request", from: "client", to: "api", label: "Request" }]}
        getMessageDisabled={(message) => message.id === "request"}
        messageActions={[{ id: "inspect-message", label: "Inspect message" }]}
        participantActions={[{ id: "inspect-participant", label: "Inspect participant" }]}
        onMessageActionSelect={onMessageActionSelect}
        onMessageSelect={onMessageSelect}
        onParticipantActionSelect={onParticipantActionSelect}
        onParticipantSelect={onParticipantSelect}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Inspect message" }));
    expect(onMessageActionSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "inspect-message" }),
      expect.objectContaining({ id: "request" }),
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Inspect participant" })[0]!);
    expect(onParticipantActionSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "inspect-participant" }),
      expect.objectContaining({ id: "client" }),
    );
    expect(onMessageSelect).not.toHaveBeenCalled();
    expect(onParticipantSelect).not.toHaveBeenCalled();
  });
});
