# Requirements Document

## Introduction

ReReader is a modern, keyboard-first RSS reader web app that resurrects the experience of Google Reader (shut down in 2013). It runs entirely in the browser as a dependency-free static web app — plain HTML, CSS, and vanilla JavaScript with no build step, no backend, and no authentication. Any static file server (or a local `file://` URL) can serve it.

The app ships with bundled demo feeds so it works fully offline from first load. Users can also import their own feed subscriptions via OPML. All reading state (read/unread, starred) is persisted locally in `localStorage`. The UI follows a three-pane layout in the spirit of Google Reader — feed list on the left, article list in the middle, and a reading pane on the right — styled with a clean dark theme and a subtle Halloween / Kiroween accent colour. Navigation is designed to be driven entirely from the keyboard.

## Glossary

- **App**: The ReReader single-page web application.
- **Feed**: A named RSS-style data source consisting of a title, a URL identifier, and a list of Articles.
- **Bundled_Feed**: A Feed whose data is defined as a static JavaScript object embedded in the app's source; it requires no network request.
- **Imported_Feed**: A Feed added to the App by parsing an OPML file supplied by the user.
- **Article**: A single news item or post belonging to a Feed, with at minimum a title, body text, publication date, and unique identifier.
- **Feed_List**: The left pane of the three-pane layout; displays all subscribed Feeds with their unread counts.
- **Article_List**: The middle pane of the three-pane layout; displays the Articles belonging to the selected Feed.
- **Reading_Pane**: The right pane of the three-pane layout; displays the full content of the selected Article.
- **Active_Feed**: The Feed currently selected in the Feed_List.
- **Active_Article**: The Article currently selected in the Article_List.
- **Unread_Count**: The number of Articles in a Feed whose Read_State is `false`.
- **Read_State**: A boolean flag per Article stored in `localStorage`; `true` means the article has been read, `false` means unread.
- **Starred_State**: A boolean flag per Article stored in `localStorage`; `true` means the article is starred.
- **OPML**: Outline Processor Markup Language — an XML format used to exchange lists of RSS feed subscriptions.
- **OPML_Parser**: The component of the App responsible for reading an OPML file and extracting Feed metadata.
- **State_Store**: The component that reads from and writes to `localStorage` to persist Read_State and Starred_State.
- **Search_Box**: The text input that filters the Article_List by title or body text.
- **Keyboard_Handler**: The component that listens for keyboard events and dispatches navigation and action commands.
- **Help_Overlay**: A modal panel listing all keyboard shortcuts, toggled by pressing `?`.
- **Demo_Data**: The set of Bundled_Feeds and their Articles embedded in the app's JavaScript source.

---

## Requirements

### Requirement 1: Bundled Demo Feeds

**User Story:** As a first-time visitor, I want the app to display realistic feed content immediately on load, so that I can explore the full interface without configuring anything or waiting for network requests.

#### Acceptance Criteria

1. THE App SHALL include at least three Bundled_Feeds defined as static data in its JavaScript source.
2. THE Demo_Data SHALL contain at least twelve Articles distributed across the Bundled_Feeds, with each Bundled_Feed containing at least two Articles.
3. THE App SHALL make zero outbound network requests when operating on Bundled_Feeds.
4. WHEN the App is loaded, THE App SHALL populate the Feed_List with all Bundled_Feeds without requiring any user action.
5. WHEN the App is loaded, THE App SHALL make the Feed_List visible and populated before any user interaction.
6. IF the App is served from a `file://` URL with no internet connection, THEN THE App SHALL support reading, starring, and navigation without error.
7. WHEN the user presses `r`, THE App SHALL reload the Demo_Data, reset all Article Read_State and Starred_State values to their default bundled values, and refresh the Feed_List and Article_List to reflect the bundled content.

---

### Requirement 2: Three-Pane Reader Layout

**User Story:** As a reader, I want a familiar three-pane layout with a feed list, article list, and reading pane, so that I can navigate and read content efficiently in a single view.

#### Acceptance Criteria

1. THE App SHALL display three panes simultaneously on a viewport at least 1024 px wide: the Feed_List on the left, the Article_List in the centre, and the Reading_Pane on the right.
2. THE Feed_List SHALL display the title and Unread_Count of every subscribed Feed; if the Unread_Count exceeds 9999, the Feed_List SHALL display "9999+" in place of the numeric count.
3. THE Article_List SHALL display the title, source Feed name, and publication date formatted as YYYY-MM-DD of each Article in the Active_Feed.
4. THE Reading_Pane SHALL display the full title, publication date formatted as YYYY-MM-DD, and body text of the Active_Article; IF the Active_Article has no body text, THEN THE Reading_Pane SHALL display a message indicating that no content is available for that article.
5. WHEN a Feed is selected in the Feed_List, THE Article_List SHALL update to show Articles belonging to that Feed within 100 ms.
6. WHEN an Article is selected in the Article_List, THE Reading_Pane SHALL update to show that Article's content within 100 ms.
7. THE App SHALL apply a background colour with an HSL lightness value of 20% or below to the entire interface.
8. THE App SHALL apply a Halloween / Kiroween accent colour (orange in the range #E05A00–#FF8C00) to interactive elements including the active Feed, active Article highlight, and icon buttons.
9. THE App SHALL render without any external CSS frameworks, fonts, or image files loaded from a network; all styling SHALL be defined in a single bundled CSS file or `<style>` block.
10. IF no Feed has been selected, THEN THE Article_List SHALL display a message indicating that no feed is selected.
11. IF the Active_Feed contains no Articles, or no Article has been selected, THEN THE Reading_Pane SHALL display a message indicating that no article is selected.

---

### Requirement 3: Read / Unread and Starred State Persistence

**User Story:** As a regular reader, I want the app to remember which articles I have read and which I have starred across page refreshes, so that I can pick up where I left off.

#### Acceptance Criteria

1. WHEN an Article is opened in the Reading_Pane, THE State_Store SHALL set its Read_State to `true` and persist that value to `localStorage`.
2. WHEN the Read_State of an Article changes, THE Article_List SHALL update the visual treatment of that Article (unread articles rendered at full opacity; read articles rendered at or below 60% opacity or with a distinct typographic style such as strikethrough or reduced weight) within 100 ms.
3. WHEN the Read_State of any Article in a Feed changes, THE Feed_List SHALL update the Unread_Count for that Feed within 100 ms.
4. WHEN the user presses `s` while an Article is Active, THE State_Store SHALL toggle the Starred_State of that Article and persist the new value to `localStorage`.
5. THE Article_List SHALL display a star icon element in the Article row for every Article whose Starred_State is `true`, and SHALL NOT render that star icon element for Articles whose Starred_State is `false` or absent.
6. WHEN the App is reloaded, THE State_Store SHALL restore all previously persisted Read_State and Starred_State values from `localStorage` within 200 ms, completing restoration before the Feed_List is rendered.
7. IF `localStorage` is unavailable or throws an exception, THEN THE State_Store SHALL fall back to in-memory state for the session and SHALL NOT crash the App.
8. THE State_Store SHALL store state keyed by the Article's globally unique identifier (the `id` field from the feed entry, falling back to the entry's canonical URL if no `id` field is present) so that state is not lost when feed order changes.

---

### Requirement 4: Keyboard-First Navigation

**User Story:** As a power user, I want to navigate and act on articles entirely from the keyboard using single-key shortcuts, so that I never need to reach for the mouse while reading.

#### Acceptance Criteria

1. WHEN the user presses `j`, THE Keyboard_Handler SHALL move the Active_Article selection to the next Article in the Article_List.
2. WHEN the user presses `k`, THE Keyboard_Handler SHALL move the Active_Article selection to the previous Article in the Article_List.
3. WHEN the user presses `j` while the last Article in the Article_List is Active, THE Keyboard_Handler SHALL keep the Active_Article on the last Article without wrapping.
4. WHEN the user presses `k` while the first Article in the Article_List is Active, THE Keyboard_Handler SHALL keep the Active_Article on the first Article without wrapping.
5. WHEN the user presses `o` or `Enter`, THE Keyboard_Handler SHALL open the Active_Article in the Reading_Pane.
6. WHEN the user presses `o` or `Enter`, THE Keyboard_Handler SHALL set the Read_State of the Active_Article to `true`.
7. WHEN the user presses `s`, THE Keyboard_Handler SHALL toggle the Starred_State of the Active_Article.
8. WHEN the user presses `m`, THE Keyboard_Handler SHALL toggle the Read_State of the Active_Article without opening it.
9. WHEN the user presses `r`, THE Keyboard_Handler SHALL reload the Demo_Data and refresh the displayed Feed and Article lists.
10. WHEN the user presses `?`, THE Keyboard_Handler SHALL display the Help_Overlay if it is not visible, or hide the Help_Overlay if it is visible.
11. WHILE the Search_Box has keyboard focus, THE Keyboard_Handler SHALL pass keypresses for `j`, `k`, `o`, `s`, `m`, and `r` through to the Search_Box as text input, without triggering any navigation action.
12. WHILE the Help_Overlay is visible, THE Keyboard_Handler SHALL close the Help_Overlay when the user presses `Escape` or `?`.
13. THE Help_Overlay SHALL list every keyboard shortcut defined in this requirement paired with a description that names the action and its effect in ten words or fewer.
14. IF the Article_List contains no Articles, THEN THE Keyboard_Handler SHALL take no action when the user presses `j`, `k`, `o`, `s`, or `m`.

---

### Requirement 5: OPML Import

**User Story:** As a user with an existing feed subscription list, I want to import an OPML file, so that my feeds appear in the app without manual data entry.

#### Acceptance Criteria

1. THE App SHALL provide a control (button or link) rendered visibly within the Feed_List viewport — not hidden, collapsed, or zero-opacity — that opens a file-chooser dialog accepting `.opml` and `.xml` files.
2. WHEN the user selects a valid OPML file, THE OPML_Parser SHALL extract the feed title and feed URL from every `<outline>` element that carries an `xmlUrl` attribute.
3. WHEN the OPML_Parser extracts at least one Feed from the file, THE App SHALL add each extracted Feed to the Feed_List.
4. WHEN a Feed extracted from OPML is added to the Feed_List, THE App SHALL populate that Feed with at least one Article from a Bundled_Feed whose source domain matches the Feed's URL domain, or from the default Bundled_Feed if no domain match exists, so that the Feed contains at least one Article.
5. WHEN the same feed URL is imported more than once, THE App SHALL not duplicate the Feed in the Feed_List, using a case-insensitive exact string comparison of the `xmlUrl` value to determine equality.
6. IF the selected file is not valid XML, THEN THE OPML_Parser SHALL display an inline error message identifying the file as unreadable.
7. IF the selected file is valid XML but contains no `<outline>` elements with an `xmlUrl` attribute, THEN THE OPML_Parser SHALL display an inline error message stating that no feeds were found.
8. THE OPML_Parser SHALL parse the file entirely in the browser using the DOM parser; it SHALL make no network request to fetch or validate feed URLs.
9. THE App SHALL preserve any Feeds already in the Feed_List when new Feeds are imported; importing SHALL append, not replace.
10. WHEN an OPML file contains a mix of valid and invalid `<outline>` elements, THE App SHALL import all `<outline>` elements with a valid `xmlUrl` attribute, skip those without, and display a message stating the count of Feeds successfully added and the count skipped.
11. WHEN the OPML_Parser successfully adds one or more Feeds to the Feed_List, THE App SHALL display a confirmation message stating the exact count of Feeds added.

---

### Requirement 6: Article Search and Filter

**User Story:** As a reader with many articles, I want to filter the article list by typing keywords, so that I can quickly locate articles on a specific topic.

#### Acceptance Criteria

1. THE App SHALL display the Search_Box in a fixed position above or within the Article_List pane.
2. WHEN the user types in the Search_Box, THE Article_List SHALL update to show only Articles whose title or body text contains the typed string as a case-insensitive substring, within 150 ms of each keystroke.
3. WHEN the Search_Box is empty, THE Article_List SHALL display all Articles in the Active_Feed without filtering.
4. WHEN the Active_Feed changes, THE App SHALL clear the Search_Box and restore the unfiltered Article_List for the new Feed.
5. WHEN the Search_Box contains a query that matches no Articles in the Active_Feed, THE Article_List SHALL display an empty-state message indicating no results were found.
6. THE Search_Box SHALL be reachable by pressing `/` from anywhere in the App when no text input has focus, moving keyboard focus into the Search_Box.
7. WHEN the user presses `Escape` while the Search_Box has focus, THE App SHALL clear the Search_Box and return keyboard focus to the Article_List.
8. IF the user types a string longer than 200 characters in the Search_Box, THEN THE App SHALL reject any character beyond the 200th and display an indicator that the maximum search length has been reached.
9. WHEN the user types in the Search_Box, THE Article_List SHALL highlight the matching substring within each visible Article title.

---

### Requirement 7: Mark All as Read

**User Story:** As a reader returning after an absence, I want to mark all articles in a feed as read in one action, so that I can clear the unread count without opening each article individually.

#### Acceptance Criteria

1. IF the Active_Feed contains at least one unread Article, THEN THE App SHALL display a "Mark all as read" button within the Article_List header.
2. WHEN the user activates the "Mark all as read" button, THE State_Store SHALL set the Read_State of every Article in the Active_Feed to `true`.
3. WHEN the user activates the "Mark all as read" button, THE State_Store SHALL persist the updated Read_State of all affected Articles to `localStorage`.
4. WHEN "Mark all as read" is activated, THE Article_List SHALL apply the read visual treatment — the same styling used for individually-read Articles — to all Articles in the Active_Feed within 100 ms.
5. WHEN "Mark all as read" is activated, THE Feed_List SHALL update the Unread_Count for the Active_Feed to zero within 100 ms.
6. IF the Active_Feed contains no unread Articles, THEN THE App SHALL disable the "Mark all as read" button.
7. IF `localStorage` is unavailable or the write operation fails, THEN THE App SHALL display an error message indicating the read states could not be saved and SHALL retain the updated Read_State in memory for the current session.

---

### Requirement 8: Offline and Static Hosting Constraints

**User Story:** As a user on a restricted network or running the app locally, I want the app to work without any internet connection and without a server-side component, so that my reading is never blocked by network or infrastructure issues.

#### Acceptance Criteria

1. THE App SHALL consist solely of static files (HTML, CSS, JavaScript) with no server-side rendering, no API endpoints, and no backend services.
2. THE App SHALL make zero outbound HTTP or HTTPS requests at any point during normal operation when using Bundled_Feeds, where normal operation excludes navigation to external URLs initiated explicitly by the user (e.g. opening an article link in a new tab).
3. THE App SHALL load and fulfill all acceptance criteria for its features when opened as a `file://` URL in a modern browser (current stable versions of Chrome, Firefox, and Safari).
4. THE App SHALL load and fulfill all acceptance criteria for its features when served from any HTTP static file server without custom routing rules or server-side logic.
5. THE App SHALL require no build step, no package manager, and no transpilation; the source files SHALL be directly executable by the browser.
6. IF the browser does not support `localStorage`, THEN THE App SHALL fall back to in-memory session state and display a notice once per browser session informing the user that state will not be persisted across sessions.
