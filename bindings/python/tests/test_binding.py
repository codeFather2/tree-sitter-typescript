from unittest import TestCase

import tree_sitter
import tree_sitter_typescript


class TestLanguage(TestCase):
    def test_typescript(self):
        language = tree_sitter.Language(tree_sitter_typescript.language_typescript())
        self.assertEqual(language.abi_version, 15)
        parser = tree_sitter.Parser(language)
        tree = parser.parse(b'import source wasm from "lib";')
        self.assertFalse(tree.root_node.has_error)

    def test_tsx(self):
        language = tree_sitter.Language(tree_sitter_typescript.language_tsx())
        self.assertEqual(language.abi_version, 15)
        parser = tree_sitter.Parser(language)
        tree = parser.parse(b"const ui = <App module={import.source(path)} />;")
        self.assertFalse(tree.root_node.has_error)
