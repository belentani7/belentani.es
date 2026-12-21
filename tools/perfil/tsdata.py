# tsdata.py — parser tolerante de literales TypeScript (arrays de objetos).
#
# Extrae `export const NAME ... = [ ... ];` sin ejecutar JS/TS y sin
# dependencias: respeta strings, comentarios, concatenación con `+`,
# trailing commas y tipos (`NAME: Foo[] =`, `as const` al final).
# Es deliberadamente pequeño: solo cubre la forma de los datos canónicos
# de src/lib/*.ts (objetos planos con strings, números, booleanos, null
# y arrays de strings).

from __future__ import annotations

import re


def _strip_comments(text: str) -> str:
    """Elimina // y /* */ sin tocar comentarios dentro de strings."""
    out: list[str] = []
    i, n = 0, len(text)
    quote: str | None = None
    while i < n:
        ch = text[i]
        if quote is not None:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(text[i + 1])
                i += 2
                continue
            if ch == quote:
                quote = None
            i += 1
            continue
        if ch in ("'", '"', "`"):
            quote = ch
            out.append(ch)
            i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            while i < n and text[i] != "\n":
                i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            i += 2
            while i + 1 < n and not (text[i] == "*" and text[i + 1] == "/"):
                if text[i] == "\n":
                    out.append("\n")
                i += 1
            i += 2
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def _find_array_span(text: str, name: str) -> str:
    m = re.search(r"\bconst\s+" + re.escape(name) + r"\b", text)
    if not m:
        raise KeyError(f"const {name!r} no encontrada")
    eq = text.find("=", m.end())
    if eq < 0:
        raise KeyError(f"const {name!r} sin asignación")
    start = text.find("[", eq)
    if start < 0:
        raise KeyError(f"const {name!r} sin array")
    depth = 0
    quote: str | None = None
    i = start
    while i < len(text):
        ch = text[i]
        if quote is not None:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                quote = None
            i += 1
            continue
        if ch in ("'", '"', "`"):
            quote = ch
        elif ch == "[":
            depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0:
                return text[start : i + 1]
        i += 1
    raise ValueError(f"array de {name!r} sin cerrar")


class _Parser:
    def __init__(self, text: str) -> None:
        self.s = text
        self.i = 0
        self.n = len(text)

    def _ws(self) -> None:
        while self.i < self.n and self.s[self.i] in " \t\r\n":
            self.i += 1

    def _peek(self) -> str:
        self._ws()
        return self.s[self.i] if self.i < self.n else ""

    def parse_value(self):
        left = self._atom()
        while True:
            self._ws()
            if self.i < self.n and self.s[self.i] == "+":
                self.i += 1
                right = self._atom()
                if isinstance(left, str) and isinstance(right, str):
                    left = left + right
                elif isinstance(left, (int, float)) and isinstance(right, (int, float)):
                    left = left + right
                else:
                    left = (left, right)  # no debería ocurrir en los datos
            else:
                return left

    def _atom(self):
        self._ws()
        if self.i >= self.n:
            raise ValueError("fin inesperado")
        ch = self.s[self.i]
        if ch == "[":
            return self._array()
        if ch == "{":
            return self._object()
        if ch in ("'", '"', "`"):
            return self._string()
        if ch == "-" or ch.isdigit():
            return self._number()
        return self._ident()

    def _array(self) -> list:
        self.i += 1  # [
        items: list = []
        while True:
            self._ws()
            if self.i < self.n and self.s[self.i] == "]":
                self.i += 1
                return items
            items.append(self.parse_value())
            self._ws()
            if self.i < self.n and self.s[self.i] == ",":
                self.i += 1
                continue
            if self.i < self.n and self.s[self.i] == "]":
                self.i += 1
                return items
            raise ValueError(f"se esperaba ',' o ']' en array (pos {self.i})")

    def _object(self) -> dict:
        self.i += 1  # {
        obj: dict = {}
        while True:
            self._ws()
            if self.i < self.n and self.s[self.i] == "}":
                self.i += 1
                return obj
            # clave: string o identificador
            if self.i < self.n and self.s[self.i] in ("'", '"', "`"):
                key = self._string()
            else:
                m = re.match(r"[A-Za-z_$][\w$]*", self.s[self.i :])
                if not m:
                    raise ValueError(f"clave inválida (pos {self.i})")
                key = m.group(0)
                self.i += len(key)
            self._ws()
            if self.i >= self.n or self.s[self.i] != ":":
                raise ValueError(f"se esperaba ':' tras {key!r}")
            self.i += 1
            obj[key] = self.parse_value()
            self._ws()
            if self.i < self.n and self.s[self.i] == ",":
                self.i += 1
                continue
            if self.i < self.n and self.s[self.i] == "}":
                self.i += 1
                return obj
            raise ValueError(f"se esperaba ',' o '}}' en objeto (pos {self.i})")

    def _string(self) -> str:
        quote = self.s[self.i]
        self.i += 1
        out: list[str] = []
        escapes = {"n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f", "\\": "\\", "'": "'", '"': '"', "`": "`", "/": "/"}
        while self.i < self.n:
            ch = self.s[self.i]
            if ch == "\\" and self.i + 1 < self.n:
                nxt = self.s[self.i + 1]
                if nxt == "u" and self.i + 5 < self.n:
                    out.append(chr(int(self.s[self.i + 2 : self.i + 6], 16)))
                    self.i += 6
                    continue
                out.append(escapes.get(nxt, nxt))
                self.i += 2
                continue
            if ch == quote:
                self.i += 1
                return "".join(out)
            out.append(ch)
            self.i += 1
        raise ValueError("string sin cerrar")

    def _number(self):
        m = re.match(r"-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?", self.s[self.i :])
        if not m:
            raise ValueError(f"número inválido (pos {self.i})")
        raw = m.group(0)
        self.i += len(raw)
        return float(raw) if any(c in raw for c in ".eE") else int(raw)

    def _ident(self):
        m = re.match(r"[A-Za-z_$][\w$]*", self.s[self.i :])
        if not m:
            raise ValueError(f"valor inválido (pos {self.i})")
        word = m.group(0)
        self.i += len(word)
        return {"true": True, "false": False, "null": None, "undefined": None}.get(word, word)


def extract_const(text: str, name: str) -> list:
    """Devuelve el array de `const NAME = [...]` como objetos Python."""
    clean = _strip_comments(text)
    span = _find_array_span(clean, name)
    result = _Parser(span).parse_value()
    if not isinstance(result, list):
        raise ValueError(f"const {name!r} no es un array")
    return result


def extract_const_from_file(path: str, name: str) -> list:
    with open(path, encoding="utf-8") as fh:
        return extract_const(fh.read(), name)
