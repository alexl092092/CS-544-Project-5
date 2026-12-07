import React, { useState, useEffect } from 'react';
import { makeLibraryWs } from '../lib/library-ws.js';
import { makeQueryUrl } from '../lib/utils.js';
function unwrap(result) {
    if (result.isOk === true) {
        return result.val;
    }
    else {
        //TODO error handling here somehow
        return undefined;
    }
}
function BookList(props) {
    const books = props.books;
    return React.createElement("ul", { id: "search-results" }, books.map(book => (React.createElement("li", { key: book.result.isbn },
        React.createElement("span", { className: "content" }, book.result.title),
        React.createElement("a", { className: "details" }, "details...")))));
}
function ScrollButton(props) {
    const links = props.links;
    if (links === undefined)
        return undefined;
    let prev = undefined;
    let next = undefined;
    if (links.prev !== undefined) {
        prev = React.createElement("a", { rel: "prev", onClick: () => { props.setSearchUrl(links.prev.href); } }, "<<");
    }
    if (links.next !== undefined) {
        next = React.createElement("a", { rel: "next", onClick: () => { props.setSearchUrl(links.next.href); } }, ">>");
    }
    return React.createElement("div", { className: "scroll" },
        prev,
        next);
}
export function App(props) {
    const { wsUrl } = props;
    const ws = makeLibraryWs(wsUrl);
    //TODO
    const [searchUrl, setSearchUrl] = useState("");
    const [books, setBooks] = useState([]);
    const [navlinks, setNavlinks] = useState(undefined);
    useEffect(() => {
        if (searchUrl === "")
            return;
        (async () => {
            const result = await ws.findBooksByUrl(searchUrl);
            const unwrapped_result = unwrap(result);
            if (unwrapped_result !== undefined) {
                setBooks(unwrapped_result.result);
                setNavlinks(unwrapped_result.links);
            }
        })();
    }, [searchUrl]);
    function blurHandler(event) {
        const built_url = makeQueryUrl(wsUrl + "/api/books", { search: event.target.value });
        setSearchUrl(built_url.toString());
    }
    return React.createElement(React.Fragment, null,
        React.createElement("ul", { id: "errors" }),
        React.createElement("form", { className: "grid-form" },
            React.createElement("label", { htmlFor: "search" }, "Search"),
            React.createElement("span", null,
                React.createElement("input", { id: "search", onBlur: blurHandler }),
                React.createElement("br", null),
                React.createElement("span", { className: "error", id: "search-error" }))),
        React.createElement("div", { id: "result" },
            React.createElement(ScrollButton, { links: navlinks, setSearchUrl: setSearchUrl }),
            React.createElement(BookList, { books: books }),
            React.createElement(ScrollButton, { links: navlinks, setSearchUrl: setSearchUrl })));
}
//# sourceMappingURL=app.js.map