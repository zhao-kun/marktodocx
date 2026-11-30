# Table Inline Code Regression Fixture

This fixture verifies that inline backtick code and mixed inline formatting inside table cells stay within a single paragraph without inserting extra line breaks.

| Column | Example with `backtick` | Notes |
| :--- | :---: | ---: |
| Standalone | `only_code` | Single inline code span |
| Leading | `code_first` followed by prose | No newline after backtick |
| Embedded | Prefix `middle_code` suffix | Keeps surrounding text inline |
| CJK inline | 层数（`L`）与维度（`D`） | No newline before or after CJK punctuation |
| Multiple | `alpha` and `beta` | Two code spans on one line |
| Mixed formatting | **bold**, [link](https://example.com), and `inline_flag` | All inline runs stay in one paragraph |
| Explicit break | `line_one`<br>line_two | Only one explicit line break |
