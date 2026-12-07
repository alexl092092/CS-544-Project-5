import React, { useState, useEffect } from 'react';
import { makeLibraryWs } from '../lib/library-ws.js';
import { makeQueryUrl } from '../lib/utils.js';
function unwrap(result, setErrors) {
    if (result.isOk === true) {
        return result.val;
    }
    else
        setErrors(result.errors);
}
function BookList(props) {
    const books = props.books;
    return React.createElement("ul", { id: "search-results" }, books.map(book => (React.createElement("li", { key: book.result.isbn },
        React.createElement("span", { className: "content" }, book.result.title),
        React.createElement("a", { className: "details", onClick: () => {
                props.setErrors([]);
                props.setSelectedBookUrl(book.links.self.href);
            } }, "details...")))));
}
function BookDetails(props) {
    const book = props.selectedBook;
    let authors = "";
    for (let i = 0; i < book.authors.length; i++) {
        authors += book.authors[i];
        if (i < book.authors.length - 1)
            authors += "; ";
    }
    return React.createElement("dl", { className: "book-details" },
        React.createElement("dt", null, "ISBN"),
        React.createElement("dd", null, book.isbn),
        React.createElement("dt", null, "Title"),
        React.createElement("dd", null, book.title),
        React.createElement("dt", null, "Authors"),
        React.createElement("dd", null, authors),
        React.createElement("dt", null, "Number of Pages"),
        React.createElement("dd", null, book.pages),
        React.createElement("dt", null, "Publisher"),
        React.createElement("dd", null, book.publisher),
        React.createElement("dt", null, "Number of Copies"),
        React.createElement("dd", null, book.nCopies),
        React.createElement("dt", null, "Borrowers"),
        React.createElement("dd", { id: "borrowers" }, "None"));
}
function ScrollButton(props) {
    const links = props.links;
    if (links === undefined)
        return undefined;
    let prev = undefined;
    let next = undefined;
    if (links.prev !== undefined) {
        prev = React.createElement("a", { rel: "prev", onClick: () => { props.setErrors([]); props.setSearchUrl(links.prev.href); } }, "<<");
    }
    if (links.next !== undefined) {
        next = React.createElement("a", { rel: "next", onClick: () => { props.setErrors([]); props.setSearchUrl(links.next.href); } }, ">>");
    }
    return React.createElement("div", { className: "scroll" },
        prev,
        next);
}
export function App(props) {
    const { wsUrl } = props;
    const ws = makeLibraryWs(wsUrl);
    //TODO
    const [errors, setErrors] = useState([]);
    const [searchUrl, setSearchUrl] = useState("");
    const [books, setBooks] = useState([]);
    const [selectedBook, setSelectedBook] = useState(undefined);
    const [selectedBookUrl, setSelectedBookUrl] = useState("");
    const [navlinks, setNavlinks] = useState(undefined);
    useEffect(() => {
        if (searchUrl === "")
            return;
        (async () => {
            const result = await ws.findBooksByUrl(searchUrl);
            const unwrapped_result = unwrap(result, setErrors);
            if (unwrapped_result !== undefined) {
                setBooks(unwrapped_result.result);
                setNavlinks(unwrapped_result.links);
            }
        })();
    }, [searchUrl]);
    useEffect(() => {
        if (selectedBookUrl === "")
            return;
        (async () => {
            const result = await ws.getBookByUrl(selectedBookUrl);
            const unwrapped_result = unwrap(result, setErrors);
            if (unwrapped_result !== undefined) {
                setSelectedBook(unwrapped_result.result);
            }
        })();
    }, [selectedBookUrl]);
    function blurHandler(event) {
        setErrors([]);
        const built_url = makeQueryUrl(wsUrl + "/api/books", { search: event.target.value });
        setSelectedBook(undefined);
        setSelectedBookUrl("");
        setSearchUrl(built_url.toString());
    }
    let current_display = undefined;
    if (selectedBook === undefined) {
        current_display = React.createElement(React.Fragment, null,
            React.createElement(ScrollButton, { links: navlinks, setSearchUrl: setSearchUrl, setErrors: setErrors }),
            React.createElement(BookList, { books: books, setSelectedBookUrl: setSelectedBookUrl, setErrors: setErrors }),
            React.createElement(ScrollButton, { links: navlinks, setSearchUrl: setSearchUrl, setErrors: setErrors }));
    }
    else {
        current_display = React.createElement(BookDetails, { selectedBook: selectedBook });
    }
    const globalErrors = [];
    const searchWidgetErrors = [];
    for (const error of errors) {
        if (error.options?.widget === "search")
            searchWidgetErrors.push(error);
        else
            globalErrors.push(error);
    }
    return React.createElement(React.Fragment, null,
        React.createElement("ul", { id: "errors" }, globalErrors.map((error, index) => (React.createElement("li", { key: index }, error.message)))),
        React.createElement("form", { className: "grid-form" },
            React.createElement("label", { htmlFor: "search" }, "Search"),
            React.createElement("span", null,
                React.createElement("input", { id: "search", onBlur: blurHandler }),
                React.createElement("br", null),
                React.createElement("span", { className: "error", id: "search-error" }, searchWidgetErrors.map(error => error.message).join("; ")))),
        React.createElement("div", { id: "result" }, current_display));
}
//# sourceMappingURL=app.js.map