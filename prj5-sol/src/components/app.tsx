import React, {useState, useEffect, Dispatch, SetStateAction} from 'react';

import { Errors } from 'cs544-js-utils';

//types defined in library.ts in earlier projects
import * as Lib from 'library-types';


import { NavLinks, LinkedResult, PagedEnvelope, SuccessEnvelope }
  from '../lib/response-envelopes.js';

import { makeLibraryWs, LibraryWs } from '../lib/library-ws.js';
import { makeQueryUrl } from '../lib/utils.js';

type AppProps = {
  wsUrl: string
};

type BookProps = {
  books: LinkedResult<Lib.XBook>[];
  setSelectedBookUrl: Dispatch<SetStateAction<string>>;
  setErrors: Dispatch<SetStateAction<Errors.Err[]>>;
};

type ScrollProps = {
  links: NavLinks;
  setSearchUrl: Dispatch<SetStateAction<string>>;
  setErrors: Dispatch<SetStateAction<Errors.Err[]>>;
};

type BookDetailsProps = {
  selectedBook: Lib.XBook;
};

function unwrap<T>(result: Errors.Result<T>, setErrors: Dispatch<SetStateAction<Errors.Err[]>>) {
  if (result.isOk === true) {
    return result.val;
  }
  else
    setErrors(result.errors);
}

function BookList(props: BookProps){
  const books = props.books;
  return <ul id="search-results">
          {books.map(book => (
              <li key={book.result.isbn}>
                  <span className="content">
                      {book.result.title}
                  </span>
                  <a className="details" onClick={() => {
                    props.setErrors([]);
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

  let authors = "";
  for(let i = 0; i < book.authors.length; i++){
    authors += book.authors[i];
    if(i < book.authors.length - 1)
      authors += "; ";
  }

  return <dl className="book-details">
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
            <dd id="borrowers">None</dd>
        </dl>;
}

function ScrollButton(props: ScrollProps){
  const links = props.links;

  if (links === undefined)
    return undefined;

  let prev: React.ReactNode = undefined;
  let next: React.ReactNode = undefined;

  if(links.prev !== undefined){
    prev=<a rel="prev" onClick={() => {props.setErrors([]);props.setSearchUrl(links.prev!.href);}}>
              &lt;&lt;
          </a>;
  }
  if(links.next !== undefined){
    next=<a rel="next" onClick={() => {props.setErrors([]);props.setSearchUrl(links.next!.href);}}>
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
  const ws = makeLibraryWs(wsUrl);

  //TODO
  const [errors, setErrors] = useState<Errors.Err[]>([]);

  const [searchUrl, setSearchUrl] = useState("");
  const [books, setBooks] = useState<LinkedResult<Lib.XBook>[]>([]);
  const [selectedBook, setSelectedBook] = useState<Lib.XBook | undefined>(undefined);
  const [selectedBookUrl, setSelectedBookUrl] = useState("");
  const [navlinks, setNavlinks] = useState<NavLinks>(undefined);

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

  function blurHandler(event: React.FocusEvent<HTMLInputElement>) {
    setErrors([]);

    const built_url = makeQueryUrl(wsUrl + "/api/books", {search: event.target.value});

    setSelectedBook(undefined);
    setSelectedBookUrl("");
    setSearchUrl(built_url.toString());
  }

  let current_display: React.ReactNode = undefined;
  if(selectedBook === undefined){
    current_display = <>
                        <ScrollButton links={navlinks} setSearchUrl={setSearchUrl} setErrors={setErrors}/>
                        <BookList books = {books} setSelectedBookUrl={setSelectedBookUrl} setErrors={setErrors}/>
                        <ScrollButton links={navlinks} setSearchUrl={setSearchUrl} setErrors={setErrors}/>
                      </>;
  } 
  else{
    current_display = <BookDetails selectedBook={selectedBook}/>;
  }

  const globalErrors: Errors.Err[] = [];
  const searchWidgetErrors: Errors.Err[] = [];

  for (const error of errors) {
      if (error.options?.widget === "search")
          searchWidgetErrors.push(error);
      else
          globalErrors.push(error);
  }

  return <>
    <ul id="errors">
      {globalErrors.map((error, index) => (
        <li key={index}>{error.message}</li>
      ))}
    </ul>

    <form className="grid-form">
      <label htmlFor="search">Search</label>
      <span>
        <input id="search"
          onBlur = {blurHandler}
        />
        <br/>
        <span className="error" id="search-error">
          {searchWidgetErrors.map(error => error.message).join("; ")}
        </span>
      </span>
    </form>

    <div id="result">
        {current_display}
    </div>
  </>

}

