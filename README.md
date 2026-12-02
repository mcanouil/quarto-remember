# Remember Extension For Quarto

`remember` is an extension for Quarto to save and restore navigation position across page visits, for HTML documents, Quarto books, and Reveal.js presentations.

Everything is kept in the reader's own browser; nothing is sent anywhere.

## Installation

```bash
quarto add mcanouil/quarto-remember@2.1.4
```

This will install the extension under the `_extensions` subdirectory.

If you're using version control, you will want to check in this directory.

## Turning the extension off

Set `enabled: false` under `extensions.remember` in the front matter of a page, and the extension adds nothing to that page.

```yaml
extensions:
  remember:
    enabled: false
```

## Documentation

The full documentation lives at <https://m.canouil.dev/quarto-remember/>: the three options, what each format stores, when the reader is prompted, and the site itself running the extension so you can try it.

[`example.qmd`](example.qmd) is a short, standalone starting point you can copy.

## Licence

[MIT](https://github.com/mcanouil/quarto-remember?tab=MIT-1-ov-file#readme).
