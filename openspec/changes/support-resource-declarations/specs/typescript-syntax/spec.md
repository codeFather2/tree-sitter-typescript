## ADDED Requirements

### Requirement: Resource declaration lists

TS and TSX SHALL produce one `using_declaration` per resource list.
The node SHALL have an anonymous `using` token and an `await` field only
for `await using`. Each binding SHALL be a `variable_declarator` in source
order with a `name` and the `type` and `value` fields when present in the input.
The following accepted forms SHALL parse without errors or missing tokens.

#### Scenario: A typed declaration has two bindings

- **WHEN** the input is `using a: T = f(), b = g();`
- **THEN** a single `using_declaration` has no `await` field
- **AND** its first declarator has name `a`, a `type_annotation` for `: T` and
  value `f()`
- **AND** its second has name `b`, no type and value `g()`

#### Scenario: Disposal and initialization can each be awaited

- **WHEN** the input is `async function f() { await using x = await open(); }`
- **THEN** the declaration's `await` field contains the first `await` token
- **AND** the declarator for `x` has an `await_expression` as its `value`

#### Scenario: A JSX initializer is specific to TSX

- **WHEN** TSX contains `using view = <View />;`
- **THEN** the declarator named `view` has a `jsx_self_closing_element` as its
  `value`
- **AND** the same source in TS has a syntax error

### Requirement: Resource declarations in loop headers

TS and TSX SHALL distinguish awaited iteration from awaited disposal.
Each of the following loop forms SHALL preserve the specified fields
and parse without errors.

#### Scenario: A classic loop declares resources

- **WHEN** the input is `for (using of: null = null;;) break;`
- **THEN** the `for_statement` has a `using_declaration` in `initializer`
- **AND** its declarator binds `of` with type `: null` and value `null`

#### Scenario: A classic loop can await disposal

- **WHEN** an async function contains `for (await using x = open();;) break;`
- **THEN** the declaration in `initializer` has an `await` field
- **AND** its declarator binds `x` with value `open()`

#### Scenario: Iteration and disposal vary independently

- **WHEN** an async function contains `for (using x of xs) {}`,
  `for await (using x of xs) {}`, `for (await using x of xs) {}`
  or `for await (await using x of xs) {}`
- **THEN** each `for_in_statement` has a `using_declaration` in `left`,
  `of` in `operator`, `xs` in `right` and a `statement_block` in `body`
- **AND** the declarator named `x` has no `value`
- **AND** only `for await` puts an `await` token directly on the loop
- **AND** only `await using` sets the declaration's `await` field

#### Scenario: An ordinary loop assigns to an identifier named using

- **WHEN** the input is `for (using of xs) {}`
- **THEN** the `left` field is the identifier `using` and `right` is `xs`
- **AND** there is no resource declaration

#### Scenario: An asynchronous resource can be named of

- **WHEN** an async function contains `for (await using of of xs) {}`
- **THEN** the declaration in `left` binds the first `of`
- **AND** the second `of` is the loop operator

### Requirement: Contextual using and line breaks

TS and TSX SHALL preserve ordinary identifier uses of `using`.
Declaration boundaries SHALL follow the compiler across comments and line
breaks. In these examples `\n` denotes a line feed.

#### Scenario: Using is an identifier in expressions

- **WHEN** the input is `using(); using = f(); using.x = v; using [a] = null;`
- **THEN** the call and three assignments parse without errors or resource
  declarations
- **AND** the final assignment's `left` is a `subscript_expression` on `using`

#### Scenario: A line break separates using from a possible binding

- **WHEN** the input is `using\nidentifier;` or `using /*\n*/ x = f();`
- **THEN** there are two error-free expression statements, the first containing
  the identifier `using`
- **AND** `using /* note */ x = f();` produces a single resource declaration

#### Scenario: Automatic semicolon insertion ends a declaration

- **WHEN** the input is `using x = f()\nnext();`
- **THEN** the declaration binds `x` with value `f()`
- **AND** a separate expression statement contains the call `next()`

#### Scenario: A line break before using differs from one after it

- **WHEN** an async function contains `await\nusing x = f();`
- **THEN** the declaration has an `await` field and binds `x`
- **AND** `await using\nx = f();` instead yields an awaited identifier followed
  by a separate assignment

### Requirement: Resource syntax and later diagnostics

TS and TSX SHALL parse the following lists without syntax errors.
TypeScript reports diagnostics for these examples during later checks.

#### Scenario: A binding can lack an initializer

- **WHEN** the input is `using x;` or an async function contains
  `await using x;`
- **THEN** the declarator has name `x` and no `value`

#### Scenario: A declaration has an export or ambient wrapper

- **WHEN** the input is `export using x = null; declare using y: null;`
- **THEN** the `export_statement` has the first `using_declaration` in
  `declaration`
- **AND** the `ambient_declaration` contains the second, with a typed binding
  named `y`
- **AND** the same wrappers preserve the `await` field for `await using`

#### Scenario: An ambient block contains a resource declaration

- **WHEN** the input is `declare namespace N { using x: null; }` or
  `declare module "M" { await using y: null; }`
- **THEN** the block contains a typed resource declaration without a value
- **AND** only the declaration of `y` has an `await` field

#### Scenario: A loop binding uses a pattern or the in operator

- **WHEN** the input is `for (using {} of xs) {}` or `for (using x in xs) {}`
- **THEN** the declaration in `left` has an `object_pattern` or identifier `x`
  as its declarator's `name`, respectively
- **AND** the corresponding `operator` is `of` or `in`

#### Scenario: The compiler recognizes an empty list in an iteration header

- **WHEN** an async function contains `for (await using of xs) {}` or
  `for await (await using of xs) {}`
- **THEN** the declaration in `left` has an `await` field and zero declarators
- **AND** `of` is the operator and `xs` is the iterable

### Requirement: Resource syntax error recovery

TS and TSX SHALL report syntax errors for the following malformed inputs.
Recovery SHALL preserve the valid neighboring syntax.

#### Scenario: An equals sign requires an initializer

- **WHEN** the input is `using x = ; next();`
- **THEN** the root's `hasError` is true and `next();` remains a separate
  expression statement
- **AND** `using x = f(); next();` parses without errors as a declaration and a
  call

#### Scenario: An awaited indexed expression cannot be an assignment target

- **WHEN** the input is `export {}; await using [a] = null;`
- **THEN** the root's `hasError` is true and there is no resource declaration
  binding `[a]`
- **AND** `export {}; await using a = null;` parses without errors and binds `a`
- **AND** `export {}; using [a] = null;` parses without errors as an indexed
  assignment after the export

#### Scenario: Repeating of after a synchronous using identifier

- **WHEN** an async function contains `for (using of of xs) {}`
- **THEN** the root's `hasError` is true and there is no declaration binding
  `of`
- **AND** `for (using of xs) {}` parses without errors with identifier `using`
  in `left`

### Requirement: Expression precedence around resource declarations

TS and TSX SHALL preserve operator nesting in initializers and ordinary
expressions. Generic calls SHALL remain distinct from logical expressions.

#### Scenario: Logical operators join two comparisons

- **WHEN** a statement or initializer contains `a < b && c > (d)` or `a < b || c > (d)`
- **THEN** the outer binary operator joins two comparisons
- **AND** `f<A & B>(v)` and `f<A | B>(v)` remain generic calls

#### Scenario: Await covers a postfix chain

- **WHEN** an async function awaits `new Client().connect()`, `new Client()[k]`, `x++` or `x--`
- **THEN** the complete call, index or update is inside the `await_expression`
- **AND** `await (x = y)` retains a parenthesized assignment

### Requirement: Resource boundaries and iteration lists

TS and TSX SHALL apply the same-line restriction between `using` and the
first binding in statements and loop headers. Other whitespace and comment
boundaries SHALL preserve the following distinctions.

#### Scenario: A comment includes a line terminator

- **WHEN** a multiline comment with a line break separates `let` from `{x} = f();`
- **THEN** the result is one lexical declaration
- **AND** the same comment between `return` and `x;` ends the return statement
- **AND** a trailing line comment in `let x = 1 // foo\ny();` stays in the declaration

#### Scenario: An identifier starts with an operator name

- **WHEN** a line terminator separates `using` from `in_value = x;` or `instanceof2 = x;`
- **THEN** the assignment starts a new statement
- **AND** the operators in `using /*\n*/ in xs;` and `using /*\n*/ instanceof C;` continue the expression

#### Scenario: Unicode whitespace surrounds the equals sign

- **WHEN** U+00A0 or U+FEFF occurs next to `=` in `using x = f();`
- **THEN** the anonymous token spans exactly `=`
- **AND** if the initializer is missing, `next();` after the semicolon remains separate

#### Scenario: Loop delimiters and line breaks

- **WHEN** the loop header is `(using x\nof xs)`
- **THEN** the declaration in `left` binds `x` and the operator is `of`
- **AND** `(using\nx of xs)`, `(await using /*\n*/ x of xs)` and `(using x = y\ntrue;)` have syntax errors
- **AND** `(using x of a,b)` has a syntax error while `(using x of (a,b))` and `(using x in a,b)` parse

#### Scenario: Bindings subject to later checks

- **WHEN** the loop header is `(using as of xs)`, `(using satisfies of xs)`, `(using x = f() of xs)` or `(using a,b of xs)`
- **THEN** the declaration preserves the named bindings and any initializer in source order
- **AND** the statement `using x!: T;` retains the binding and its type

#### Scenario: A loop body or combined wrapper contains a declaration

- **WHEN** a resource declaration occurs in a loop body or under `export declare`
- **THEN** the structural check distinguishes the body from the header and verifies both wrapper modifiers
- **AND** the check detects missing anonymous keywords and incorrect nesting of calls and awaited expressions even when binding ranges match
