# Cockpit

A calm instrument panel beside your Claude Code chat. It shows what Claude is doing, how much of your limits is left, and what needs you, in plain words.

<p>
  <img src="docs/panel-dark.png" width="360" alt="Cockpit in dark mode, after a reply: a short summary, your tasks, a next idea, other chats, and gauges for your limits, context and cache.">
  <img src="docs/panel-light.png" width="360" alt="The same panel in light mode.">
</p>

*Shown with sample data.*

## What it shows

- **Status:** what Claude is working on, for how long, and whether it needs you, is finished or may be stuck.
- **In short:** a sentence or two on what a long reply said.
- **Your turn:** what you still have to answer, do or check. Tick things off as you go.
- **Next idea:** a sensible next step, ready to put in your message box. It is never sent for you.
- **Other chats:** chats that need you or just finished. In the desktop app, click one to open it.
- **Limits:** your 5-hour and weekly limits, and whether your current pace will last.
- **Context and cache:** how full the chat is and whether its cache is warm, with a button when there is something to do.
- **Save points:** unsaved files in your Git project, and a button that asks Claude to save them.
- **More, one click away:** trends, cost per reply, what fills the context, today's total, and a plain explanation of every term.

Turn parts on or off under **Choose what shows**, at the bottom of the panel.

### Permission requests

When Claude asks for permission, Cockpit says what you would be allowing and how closely to look.

<img src="docs/permission.png" width="360" alt="Three permission requests, each with a description and a color: amber for making a folder, red for deleting pictures, red for putting a project online.">

- **Green:** only looks, changes nothing.
- **Amber:** makes changes.
- **Red:** look closely first. It deletes, sends, installs from the internet or changes your system.

Fixed rules choose the color. A small AI model can make it stricter, never more relaxed. Cockpit never answers a request for you. **The color is a guide, not a guarantee, so read the request itself when it matters.**

## Install

You need Claude Code 2.1.358 or newer.

**In a terminal**, at the Claude Code prompt:

```text
/plugin install cockpit --marketplace spencerharris192/cockpit
```

Answer `y` to add the marketplace, then press Enter to install it for yourself.

**In the desktop app:** click **+** next to the message box, then **Plugins**. Choose **Add marketplace**, enter `spencerharris192/cockpit`, then choose **Add plugin**.

The panel opens by itself in new chats. If you close it, type `/cockpit` to bring it back.

**To remove it:** `/plugin uninstall cockpit`

## What it uses and what it keeps

- **Your Claude usage.** While the panel is on screen, a small, inexpensive model (Haiku) writes the status line, reads each finished reply once, and explains each permission request. These short calls count toward your own usage. They stop within about three minutes of closing the panel.
- **Buttons that use more.** *Keep warm* sends one short request on your current model, with the whole chat behind it. *Save now* and *Wrap up* ask Claude in the chat. None of them run unless you press them.
- **What the small calls contain.** Parts of your message and Claude's reply, the latest steps Claude took, or the action being requested. They go to Claude through your own account, like the rest of your chat, and nowhere else.
- **Files on your computer.** Claude Code keeps Cockpit's small data file on your machine: limit readings, today's replies in a few words with their cost, the names of chats with news, and your panel choices.
- **Programs it runs.** `git status` and `git log`, to see whether your work is saved, and your system's link opener when you click another chat.

Costs shown are estimates, not your bill.

## Good to know

- Developed and used on Windows, in the Claude desktop app. The other places Claude Code can draw a panel are covered by automatic tests only.
- Limits appear only on plans that have them. Otherwise those gauges show a dash.
- Cockpit relies on Claude Code's plugin interface, which is still changing, so an update to Claude Code may require an update here.

## Working on it

```text
claude --plugin-dir <this folder>        run it from your copy
claude plugin validate <this folder>     check the plugin
claude plugin test <this folder>         run the tests
```

| Where | What |
| --- | --- |
| `hooks/register.tsx` | the panel and everything it listens to |
| `hooks/risk.ts` | the rules behind the permission colors |
| `hooks/reader.ts` | the instructions given to the small model |
| `hooks/draw.ts`, `hooks/clock.tsx` | gauges, charts and timers |
| `tests/` | the tests |

If a permission request ever gets a color that is too relaxed, please open an issue with the command, leaving out anything private.

## License

[MIT](LICENSE). An independent project, not made or endorsed by Anthropic. Built with Claude Code.
