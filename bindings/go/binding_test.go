package tree_sitter_typescript_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_typescript "github.com/tree-sitter/tree-sitter-typescript/bindings/go"
)

func TestParsers(t *testing.T) {
	for _, tc := range []struct {
		name     string
		language *tree_sitter.Language
		source   string
	}{
		{"typescript", tree_sitter.NewLanguage(tree_sitter_typescript.LanguageTypescript()), "import source wasm from 'lib';"},
		{"tsx", tree_sitter.NewLanguage(tree_sitter_typescript.LanguageTSX()), "const ui = <App module={import.source(path)} />;"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if got := tc.language.AbiVersion(); got != 15 {
				t.Fatalf("expected ABI 15, got %d", got)
			}
			parser := tree_sitter.NewParser()
			defer parser.Close()
			if err := parser.SetLanguage(tc.language); err != nil {
				t.Fatal(err)
			}
			tree := parser.Parse([]byte(tc.source), nil)
			defer tree.Close()
			if tree.RootNode().HasError() {
				t.Fatalf("parse failed for %s", tc.source)
			}
		})
	}
}
