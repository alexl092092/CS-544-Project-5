
import React, {useState, useEffect, Dispatch, SetStateAction} from 'react';

import { Errors } from 'cs544-js-utils';

//types defined in library.ts in earlier projects
import * as Lib from 'library-types';

import { NavLinks, LinkedResult }
  from '../lib/response-envelopes.js';

import { makeLibraryWs } from '../lib/library-ws.js';
import { makeQueryUrl } from '../lib/utils.js';

type AppProps = {
  wsUrl: string
};

type BookProps = {
  books: LinkedResult<Lib.XBook>[];
  setSelectedBookUrl: Dispatch<SetStateAction<string>>;
};

type ScrollProps = {
  links: NavLinks;
  setSearchUrl: Dispatch<SetStateAction<string>>;
};

type BookDetailsProps = {
  selectedBook: Lib.XBook;
  lends: Lib.Lend[];

  checkoutPatron: string;
  returnPatron: string;

  setCheckoutPatron: Dispatch<SetStateAction<string>>;
  setReturnPatron: Dispatch<SetStateAction<string>>;

  handleCheckout: () => void;
  handleReturn: () => void;

  error: string;
};

function unwrap<T>(result: Errors.Result<T>) {
  if (result.isOk === true) {
    return result.val;
  }
  else {
    // TODO: error handling
    return undefined;
  }
}

function BookList(props: BookProps) {
  const books = props.books;

  return <ul id="search-results">
    {books.map(book => (
      <li key={book.result.isbn}>
        <span className="content">
          {book.result.title}
        </span>

        <a className="details" onClick={() => {
          props.setSelectedBookUrl(book.links.self.href);
        }}>
          details...
        </a>
      </li>
    ))}
  </ul>;
}

function BookDetails(props: BookDetailsProps) {
  const book = props.selectedBook;
  const lends = props.lends;

  let authors = "";

  for (let i = 0; i < book.authors.length; i++) {
    authors += book.authors[i];

    if (i < book.authors.length - 1)
      authors += "; ";
  }

  return <>
    <dl className="book-details">
      <dt>ISBN</dt>
      <dd>{book.isbn}</dd>

      <dt>Title</dt>
      <dd>{book.title}</dd>

      <dt>Authors</dt>
      <dd>{authors}</dd>

      <dt>Number of Pages</dt>
      <dd>{book.pages}</dd>

      <dt>Publisher</dt>
      <dd>{book.publisher}</dd>

      <dt>Number of Copies</dt>
      <dd>{book.nCopies}</dd>

      <dt>Borrowers</dt>
      <dd id="borrowers">
        {lends.length === 0
          ? "None"
          : lends.map(lend => lend.patronId).join(", ")}
      </dd>
    </dl>

    <div className="lending-controls">
      <h3>Checkout Book</h3>

      <input
        type="text"
        placeholder="Patron ID"
        value={props.checkoutPatron}
        onChange={e =>
          props.setCheckoutPatron(e.target.value)
        }
      />

      <button type="button" onClick={props.handleCheckout}>
        Checkout
      </button>

      <h3>Return Book</h3>

      <input
        type="text"
        placeholder="Patron ID"
        value={props.returnPatron}
        onChange={e =>
          props.setReturnPatron(e.target.value)
        }
      />

      <button type="button" onClick={props.handleReturn}>
        Return
      </button>

      <div className="error">
        {props.error}
      </div>
    </div>
  </>;
}

function ScrollButton(props: ScrollProps) {
  const links = props.links;

  if (links === undefined)
    return undefined;

  let prev: React.ReactNode = undefined;
  let next: React.ReactNode = undefined;

  if (links.prev !== undefined) {
    prev = <a rel="prev" onClick={() => {
      props.setSearchUrl(links.prev!.href);
    }}>
      &lt;&lt;
    </a>;
  }

  if (links.next !== undefined) {
    next = <a rel="next" onClick={() => {
      props.setSearchUrl(links.next!.href);
    }}>
      &gt;&gt;
    </a>;
  }

  return <div className="scroll">
    {prev}
    {next}
  </div>;
}

export function App(props: AppProps) {

  const { wsUrl } = props;

  const [ws] = useState(() => makeLibraryWs(wsUrl));

  // Search-related state
  const [searchUrl, setSearchUrl] = useState("");
  const [books, setBooks] =
    useState<LinkedResult<Lib.XBook>[]>([]);
  const [navlinks, setNavlinks] =
    useState<NavLinks>(undefined);

  // Selected book state
  const [selectedBook, setSelectedBook] =
    useState<Lib.XBook | undefined>(undefined);
  const [selectedBookUrl, setSelectedBookUrl] = useState("");

  // NEW: Lending state
  const [lends, setLends] = useState<Lib.Lend[]>([]);


  // Patron ID inputs
  const [checkoutPatron, setCheckoutPatron] = useState("");
  const [returnPatron, setReturnPatron] = useState("");

  const [pendingLend, setPendingLend] =
    useState<Lib.Lend | undefined>(undefined);

  const [pendingAction, setPendingAction] =
    useState<"checkout" | "return" | undefined>(undefined);
  
  const [globalErrors, setGlobalErrors] = useState<string[]>([]);
  const [searchError, setSearchError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  
  
  // EFFECT 1: Search for books when searchUrl changes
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

  }, [searchUrl, ws]);


  // EFFECT 2: Retrieve selected book details
  useEffect(() => {
    if (selectedBookUrl === "")
      return;

    (async () => {
      const result = await ws.getBookByUrl(selectedBookUrl);
      const unwrapped_result = unwrap(result);

      if (unwrapped_result !== undefined) {
        setSelectedBook(unwrapped_result.result);
      }
    })();

  }, [selectedBookUrl, ws]);


  // NEW EFFECT 3: Retrieve lending information
  // Whenever selectedBook changes, retrieve its lendings.
  useEffect(() => {
    if (selectedBook === undefined)
      return;

    // Clear old lending information
    setLends([]);

    (async () => {
      const result = await ws.getLends(selectedBook.isbn);
      const unwrapped_result = unwrap(result);

      if (unwrapped_result !== undefined) {
        setLends(unwrapped_result);
      }
    })();

  }, [selectedBook, ws]);


  // Retrieve lending information whenever selectedBook changes
  useEffect(() => {
    if (selectedBook === undefined)
      return;

    (async () => {
      const result = await ws.getLends(selectedBook.isbn);

      if (result.isOk) {
        setLends(result.val);
      }
      else {
        setDetailsError(
          result.errors.map(err => err.message).join(", ")
        );
      }
    })();

  }, [selectedBook, ws]);

  useEffect(() => {
  if (pendingLend === undefined || pendingAction === undefined)
    return;

  (async () => {
    let result;

    if (pendingAction === "checkout") {
      result = await ws.checkoutBook(pendingLend);
    }
    else {
      result = await ws.returnBook(pendingLend);
    }

    if (result.isOk) {
      // Refresh borrowers after successful operation
      const lendsResult = await ws.getLends(pendingLend.isbn);

      if (lendsResult.isOk) {
        setLends(lendsResult.val);
      }
      else {
        setDetailsError(
          lendsResult.errors.map(err => err.message).join(", ")
        );
      }
    }
    else {
      setDetailsError(
        result.errors.map(err => err.message).join(", ")
      );
    }

    setPendingLend(undefined);
    setPendingAction(undefined);
  })();

}, [pendingLend, pendingAction, ws]);



function handleCheckout() {
  if (selectedBook === undefined || checkoutPatron.trim() === "")
    return;

  setDetailsError("");

  setPendingLend({
    isbn: selectedBook.isbn,
    patronId: checkoutPatron.trim()
  });

  setPendingAction("checkout");
}

function handleReturn() {
  if (selectedBook === undefined || returnPatron.trim() === "")
    return;

  setDetailsError("");

  setPendingLend({
    isbn: selectedBook.isbn,
    patronId: returnPatron.trim()
  });

  setPendingAction("return");
}

  // Search input handler
  function blurHandler(event: React.FocusEvent<HTMLInputElement>) {
    const built_url = makeQueryUrl(
      wsUrl + "/api/books",
      { search: event.target.value }
    );

    setSelectedBook(undefined);
    setSelectedBookUrl("");
    setLends([]);

    setSearchUrl(built_url.toString());
  }


  // Decide what to display
  let current_display: React.ReactNode = undefined;

  if (selectedBook === undefined) {
    current_display = <>
      <ScrollButton
        links={navlinks}
        setSearchUrl={setSearchUrl}
      />

      <BookList
        books={books}
        setSelectedBookUrl={setSelectedBookUrl}
      />

      <ScrollButton
        links={navlinks}
        setSearchUrl={setSearchUrl}
      />
    </>;
  }
  else {
    current_display = <BookDetails
    selectedBook={selectedBook}
    lends={lends}
    checkoutPatron={checkoutPatron}
    returnPatron={returnPatron}
    setCheckoutPatron={setCheckoutPatron}
    setReturnPatron={setReturnPatron}
    handleCheckout={handleCheckout}
    handleReturn={handleReturn}
    error={detailsError}
    />;
  }


  return <>
    <ul id="errors"></ul>

    <form className="grid-form">
      <label htmlFor="search">Search</label>

      <span>
        <input
          id="search"
          onBlur={blurHandler}
        />

        <br/>

        <span className="error" id="search-error"></span>
      </span>
    </form>

    <div id="result">
      {current_display}
    </div>
  </>;
}

// function formatErrors(errors: Errors.Err[]): string[] {
//   return errors.map(err => {
//     if (typeof err === "string")
//       return err;

//     if (typeof err === "object" && err !== null && "message" in err)
//       return String(err.message);

//     return String(err);
//   });
// }