#include "tree_sitter/parser.h"

#include <wctype.h>

enum TokenType {
    AUTOMATIC_SEMICOLON,
    TEMPLATE_CHARS,
    TERNARY_QMARK,
    HTML_COMMENT,
    LOGICAL_OR,
    ESCAPE_SEQUENCE,
    REGEX_PATTERN,
    JSX_TEXT,
    FUNCTION_SIGNATURE_AUTOMATIC_SEMICOLON,
    ERROR_RECOVERY,
    RESOURCE_EQUALS,
    RESOURCE_USING,
    USING_AUTOMATIC_SEMICOLON,
    RETURN_AUTOMATIC_SEMICOLON,
};

static void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

static void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

static bool scan_template_chars(TSLexer *lexer) {
    lexer->result_symbol = TEMPLATE_CHARS;
    for (bool has_content = false;; has_content = true) {
        lexer->mark_end(lexer);
        switch (lexer->lookahead) {
            case '`':
                return has_content;
            case '\0':
                return false;
            case '$':
                advance(lexer);
                if (lexer->lookahead == '{') {
                    return has_content;
                }
                break;
            case '\\':
                return has_content;
            default:
                advance(lexer);
        }
    }
}

static bool is_line_break(int32_t c) {
    return c == '\n' || c == '\r' || c == 0x2028 || c == 0x2029;
}

// ECMAScript WhiteSpace and LineTerminator, independent of the C locale.
static bool is_space(int32_t c) {
    return (c >= '\t' && c <= '\r') || c == ' ' || c == 0x00a0 || c == 0x1680 ||
           (c >= 0x2000 && c <= 0x200a) || is_line_break(c) || c == 0x202f ||
           c == 0x205f || c == 0x3000 || c == 0xfeff;
}

static bool continues_identifier(int32_t c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
           c == '_' || c == '$' || c == '\\' || (c >= 0x80 && !is_space(c));
}

static bool scan_whitespace_and_comments(TSLexer *lexer, bool *line_break) {
    for (;;) {
        while (is_space(lexer->lookahead)) {
            *line_break |= is_line_break(lexer->lookahead);
            advance(lexer);
        }

        if (lexer->lookahead == '/') {
            advance(lexer);

            if (lexer->lookahead == '/') {
                advance(lexer);
                while (lexer->lookahead != 0 && !is_line_break(lexer->lookahead)) {
                    advance(lexer);
                }
            } else if (lexer->lookahead == '*') {
                advance(lexer);
                while (lexer->lookahead != 0) {
                    *line_break |= is_line_break(lexer->lookahead);
                    if (lexer->lookahead == '*') {
                        advance(lexer);
                        if (lexer->lookahead == '/') {
                            advance(lexer);
                            break;
                        }
                    } else {
                        advance(lexer);
                    }
                }
            } else {
                return false;
            }
        } else {
            return true;
        }
    }
}

// Leave a dangling '=' to recovery so ';' ends the declaration instead of
// allowing the next statement to be consumed as the initializer.
static bool scan_resource_equals(TSLexer *lexer) {
    advance(lexer);
    lexer->mark_end(lexer);
    lexer->result_symbol = RESOURCE_EQUALS;
    bool line_break = false;
    return !scan_whitespace_and_comments(lexer, &line_break) || lexer->lookahead != ';';
}

static bool scan_resource_using(TSLexer *lexer) {
    for (const char *p = "using"; *p; ++p) {
        if (lexer->lookahead != *p) {
            return false;
        }
        advance(lexer);
    }
    if (continues_identifier(lexer->lookahead)) {
        return false;
    }
    lexer->mark_end(lexer);
    lexer->result_symbol = RESOURCE_USING;
    bool newline = false;
    return scan_whitespace_and_comments(lexer, &newline) && !newline &&
           (continues_identifier(lexer->lookahead) || lexer->lookahead == '{');
}

static bool scan_automatic_semicolon(TSLexer *lexer, const bool *valid_symbols, bool line_break) {
    lexer->result_symbol = AUTOMATIC_SEMICOLON;
    // Inspect comments only where the grammar restricts a line break.
    // Otherwise let the internal lexer attach them before attempting ASI.
    if (!line_break && lexer->lookahead == '/' && !valid_symbols[ERROR_RECOVERY] &&
        (valid_symbols[USING_AUTOMATIC_SEMICOLON] || valid_symbols[RETURN_AUTOMATIC_SEMICOLON])) {
        if (!scan_whitespace_and_comments(lexer, &line_break) || !line_break) {
            return false;
        }
        if (valid_symbols[RETURN_AUTOMATIC_SEMICOLON]) {
            lexer->result_symbol = RETURN_AUTOMATIC_SEMICOLON;
            return true;
        }
        lexer->result_symbol = USING_AUTOMATIC_SEMICOLON;
    } else if (!valid_symbols[AUTOMATIC_SEMICOLON] && !valid_symbols[FUNCTION_SIGNATURE_AUTOMATIC_SEMICOLON]) {
        return false;
    }
    if (!line_break) {
        if (lexer->lookahead == 0) {
            return true;
        }
        if (lexer->lookahead == '}') {
            // Automatic semicolon insertion breaks detection of object patterns
            // in a typed context:
            //   type F = ({a}: {a: number}) => number;
            // Therefore, disable automatic semicolons when followed by typing
            do {
                skip(lexer);
            } while (iswspace(lexer->lookahead));
            if (lexer->lookahead == ':') {
                return valid_symbols[LOGICAL_OR]; // Don't return false if we're in a ternary by checking if || is valid
            }
            return true;
        }
        return false;
    }

    if (!scan_whitespace_and_comments(lexer, &line_break)) {
        return false;
    }

    switch (lexer->lookahead) {
        case '`':
        case ',':
        case '.':
        case ';':
        case '*':
        case '%':
        case '>':
        case '<':
        case '=':
        case '?':
        case '^':
        case '|':
        case '&':
        case '/':
        case ':':
            return false;

        case '{':
            if (valid_symbols[FUNCTION_SIGNATURE_AUTOMATIC_SEMICOLON]) {
                return false;
            }
            break;

            // Don't insert a semicolon before a '[' or '(', unless we're parsing
            // a type. Detect whether we're parsing a type or an expression using
            // the validity of a binary operator token.
        case '(':
        case '[':
            if (valid_symbols[LOGICAL_OR] || lexer->result_symbol == USING_AUTOMATIC_SEMICOLON) {
                return false;
            }
            break;

            // Insert a semicolon before `--` and `++`, but not before binary `+` or `-`.
        case '+':
            skip(lexer);
            return lexer->lookahead == '+';
        case '-':
            skip(lexer);
            return lexer->lookahead == '-';

            // Don't insert a semicolon before `!=`, but do insert one before a unary `!`.
        case '!':
            skip(lexer);
            return lexer->lookahead != '=';

            // Don't insert a semicolon before `in` or `instanceof`, but do insert one
            // before an identifier.
        case 'i':
            skip(lexer);

            if (lexer->lookahead != 'n') {
                return true;
            }
            skip(lexer);

            if (!continues_identifier(lexer->lookahead)) {
                return false;
            }

            for (unsigned i = 0; i < 8; i++) {
                if (lexer->lookahead != "stanceof"[i]) {
                    return true;
                }
                skip(lexer);
            }

            if (!continues_identifier(lexer->lookahead)) {
                return false;
            }
            break;
    }

    return true;
}

static bool scan_ternary_qmark(TSLexer *lexer) {
    for (;;) {
        if (!iswspace(lexer->lookahead)) {
            break;
        }
        skip(lexer);
    }

    if (lexer->lookahead == '?') {
        advance(lexer);

        /* Optional chaining. */
        if (lexer->lookahead == '?' || lexer->lookahead == '.') {
            return false;
        }

        lexer->mark_end(lexer);
        lexer->result_symbol = TERNARY_QMARK;

        /* TypeScript optional arguments contain the ?: sequence, possibly
           with whitespace. */
        for (;;) {
            if (!iswspace(lexer->lookahead)) {
                break;
            }
            advance(lexer);
        }

        if (lexer->lookahead == ':' || lexer->lookahead == ')' || lexer->lookahead == ',') {
            return false;
        }

        if (lexer->lookahead == '.') {
            advance(lexer);
            if (iswdigit(lexer->lookahead)) {
                return true;
            }
            return false;
        }
        return true;
    }
    return false;
}

static bool scan_closing_comment(TSLexer *lexer) {
    while (iswspace(lexer->lookahead) || lexer->lookahead == 0x2028 || lexer->lookahead == 0x2029) {
        skip(lexer);
    }

    const char *comment_start = "<!--";
    const char *comment_end = "-->";

    if (lexer->lookahead == '<') {
        for (unsigned i = 0; i < 4; i++) {
            if (lexer->lookahead != comment_start[i]) {
                return false;
            }
            advance(lexer);
        }
    } else if (lexer->lookahead == '-') {
        for (unsigned i = 0; i < 3; i++) {
            if (lexer->lookahead != comment_end[i]) {
                return false;
            }
            advance(lexer);
        }
    } else {
        return false;
    }

    while (lexer->lookahead != 0 && lexer->lookahead != '\n' && lexer->lookahead != 0x2028 &&
           lexer->lookahead != 0x2029) {
        advance(lexer);
    }

    lexer->result_symbol = HTML_COMMENT;
    lexer->mark_end(lexer);

    return true;
}

static bool scan_jsx_text(TSLexer *lexer) {
    // saw_text will be true if we see any non-whitespace content, or any whitespace content that is not a newline and
    // does not immediately follow a newline.
    bool saw_text = false;
    // at_newline will be true if we are currently at a newline, or if we are at whitespace that is not a newline but
    // immediately follows a newline.
    bool at_newline = false;

    while (lexer->lookahead != 0 && lexer->lookahead != '<' && lexer->lookahead != '>' && lexer->lookahead != '{' &&
           lexer->lookahead != '}' && lexer->lookahead != '&') {
        bool is_wspace = iswspace(lexer->lookahead);
        if (lexer->lookahead == '\n') {
            at_newline = true;
        } else {
            // If at_newline is already true, and we see some whitespace, then it must stay true.
            // Otherwise, it should be false.
            //
            // See the table below to determine the logic for computing `saw_text`.
            //
            // |------------------------------------|
            // | at_newline | is_wspace | saw_text  |
            // |------------|-----------|-----------|
            // | false (0)  | false (0) | true  (1) |
            // | false (0)  | true  (1) | true  (1) |
            // | true  (1)  | false (0) | true  (1) |
            // | true  (1)  | true  (1) | false (0) |
            // |------------------------------------|

            at_newline &= is_wspace;
            if (!at_newline) {
                saw_text = true;
            }
        }

        advance(lexer);
    }

    lexer->result_symbol = JSX_TEXT;
    return saw_text;
}

static inline bool external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    if (valid_symbols[TEMPLATE_CHARS]) {
        if (valid_symbols[AUTOMATIC_SEMICOLON]) {
            return false;
        }
        return scan_template_chars(lexer);
    }

    if (valid_symbols[JSX_TEXT] && scan_jsx_text(lexer)) {
        return true;
    }

    bool asi = valid_symbols[AUTOMATIC_SEMICOLON] || valid_symbols[FUNCTION_SIGNATURE_AUTOMATIC_SEMICOLON];
    if (asi || valid_symbols[USING_AUTOMATIC_SEMICOLON] || valid_symbols[RETURN_AUTOMATIC_SEMICOLON] ||
        valid_symbols[RESOURCE_EQUALS] || valid_symbols[RESOURCE_USING]) {
        // Keep a zero-width ASI position before trivia. A resource token
        // marks its own end before looking ahead across whitespace/comments.
        lexer->mark_end(lexer);
        bool line_break = false;
        while (is_space(lexer->lookahead)) {
            line_break |= is_line_break(lexer->lookahead);
            skip(lexer);
        }
        if (!valid_symbols[ERROR_RECOVERY]) {
            if (lexer->lookahead == '=' && valid_symbols[RESOURCE_EQUALS]) {
                return scan_resource_equals(lexer);
            }
            if (lexer->lookahead == 'u' && valid_symbols[RESOURCE_USING] && (!asi || !line_break)) {
                return scan_resource_using(lexer);
            }
        }
        if (asi || valid_symbols[USING_AUTOMATIC_SEMICOLON] || valid_symbols[RETURN_AUTOMATIC_SEMICOLON]) {
            if (valid_symbols[TERNARY_QMARK] && lexer->lookahead == '?') {
                return scan_ternary_qmark(lexer);
            }
            return scan_automatic_semicolon(lexer, valid_symbols, line_break);
        }
    }
    if (valid_symbols[TERNARY_QMARK]) {
        return scan_ternary_qmark(lexer);
    }

    if (valid_symbols[HTML_COMMENT] && !valid_symbols[LOGICAL_OR] && !valid_symbols[ESCAPE_SEQUENCE] &&
        !valid_symbols[REGEX_PATTERN]) {
        return scan_closing_comment(lexer);
    }

    return false;
}
