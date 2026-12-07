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
  books: LinkedResult<Lib.XBook>[]
};

type ScrollProps = {
  links: NavLinks;
  setSearchUrl: Dispatch<SetStateAction<string>>;
}

function unwrap<T>(result: Errors.Result<T>) {
  if (result.isOk === true) {
      return result.val;
  }
  else {
      //TODO error handling here somehow
      return undefined;
  }
}

function BookList(props: BookProps){
  const books = props.books;
  return <ul id="search-results">
          {books.map(book => (
              <li key={book.result.isbn}>
                  <span className="content">
                      {book.result.title}
                  </span>
                  <a className="details">details...</a>
              </li>
          ))}
        </ul>;
} 

function ScrollButton(props: ScrollProps){
  const links = props.links;

  if (links === undefined)
    return undefined;

  let prev: React.ReactNode = undefined;
  let next: React.ReactNode = undefined;

  if(links.prev !== undefined){
    prev=<a rel="prev" onClick={() => {props.setSearchUrl(links.prev!.href);}}>
              &lt;&lt;
          </a>;
  }
  if(links.next !== undefined){
    next=<a rel="next" onClick={() => {props.setSearchUrl(links.next!.href);}}>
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
  const [searchUrl, setSearchUrl] = useState("");
  const [books, setBooks] = useState<LinkedResult<Lib.XBook>[]>([]);
  const [navlinks, setNavlinks] = useState<NavLinks>(undefined);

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

  function blurHandler(event: React.FocusEvent<HTMLInputElement>) {
    const built_url = makeQueryUrl(wsUrl + "/api/books", {search: event.target.value});
    setSearchUrl(built_url.toString());
  }

  return <>
    <ul id="errors"></ul>

    <form className="grid-form">
      <label htmlFor="search">Search</label>
      <span>
        <input id="search"
          onBlur = {blurHandler}
        />
        <br/>
        <span className="error" id="search-error"></span>
      </span>
    </form>

    <div id="result">
        <ScrollButton links={navlinks} setSearchUrl={setSearchUrl}/>
        <BookList books = {books}/>
        <ScrollButton links={navlinks} setSearchUrl={setSearchUrl}/>
    </div>
  </>

}

