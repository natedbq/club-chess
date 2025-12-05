import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { FIFOCache } from "../utilities/fifo-cache";
import { Book, Chapter, Page } from "../chess-logic/models";
import { finalize, forkJoin, map } from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class BookService {
  private readonly api: string = "http://localhost/chess.api";

  constructor(private http: HttpClient) { }

  
  public getBookByStudyId(studyId: string)  {
    return this.http.get<Book[]>(`${this.api}/book/study/${studyId}`).pipe(map((studies) => {
            let books = studies.map(b => Book.toBook(b));
            return books;
        }));
  }

  public static getFakeBook(studyId: string): Book[]  {
    let book = new Book(studyId);
    book.title = "On The Opening";
    let c1 = new Chapter(book.id);
    c1.title = "The Basics";
    let c1p1 = new Page(c1.id);
    c1p1.title = "Key Position";
    let c1p2 = new Page(c1.id);
    c1p2.title = "Long Castle is The Goal";
    c1.pages = [c1p1,c1p2];
    

    let c2 = new Chapter(book.id);
    c2.title = "The Ideas";
    let c2p1 = new Page(c2.id);
    c2p1.title = "Bishop Out";
    c2p1.fen = 'rnbqkbnr/ppp1pppp/8/3ppp2/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    let c2p2 = new Page(c2.id);
    c2p2.title = "Long Castle for Fast Pawn Storm";
    c2p2.fen = 'rnbqk3/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    c2.pages = [c2p1, c2p2];

    let c3 = new Chapter(book.id);
    c3.title = "The Traps";
    let c3p1 = new Page(c3.id);
    c3p1.title = "Scholar's Mate";
    c3p1.fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    c3p1.hide = true;
    c3p1.fastForward = true;
    let c3p2 = new Page(c3.id);
    c3p2.title = "Scholar's Mate";
    c3p2.fen = 'rnb1kbnr/ppp1pppp/8/q7/8/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 4';
    c3p2.hide = true;
    c3p2.fastForward = true;
    let c3p3 = new Page(c3.id);
    c3p3.title = "Scholar's Mate";
    c3p3.fen = 'rnb1kqqq/7p/n2p4/8/8/8/P1PP1PPP/RNBQKBNR w KQkq - 0 3';
    c3p3.fastForward = true;
    let c3p4 = new Page(c3.id);
    c3p4.title = "The Queen Sac";
    c3p4.fen = 'rnb1kqqq/2p1pppp/n2p4/8/8/8/P1PP1PPP/RNBQKBNR w KQkq - 0 3';
    c3p4.hide = true;
    c3p4.fastForward = true;
    let c3p5 = new Page(c3.id);
    c3p5.title = "The Queen Sac";
    c3p5.fen = 'rnb1kqqq/ppp1pppp/n2p4/8/8/4p3/P1PP1PPP/RNB1KBNR w KQkq - 0 3';
    c3.pages = [c3p1,c3p2,c3p3,c3p4,c3p5];


    let c4 = new Chapter(book.id);
    c4.title = "The Rules";
    let c4p1 = new Page(c4.id);
    c4p1.title = "Don't Lose";
    c4p1.fen = 'rnb1kqqq/ppp1pppp/n2p4/8/8/8/P1PP1PPP/RNBQKBNR w KQkq - 0 3';
    c4.pages = [c4p1];

    let c5 = new Chapter(book.id);
    c5.title = "Special Thanks";
    let c5p1 = new Page(c5.id);
    c5p1.title = "To Hikaru";
    c5p1.fen = 'rnb1kqqq/ppp1pppp/8/8/8/8/P1PP1PPP/RNBQKBNR w KQkq - 0 3';
    let c5p2 = new Page(c5.id);
    c5p2.title = "To Levi";
    c5p2.fen = 'rn2kbnr/ppp1pppp/6b1/q7/3P2P1/2N5/PPP2P1P/R1BQKBNR w KQkq - 1 6';
    let c5p3 = new Page(c5.id);
    c5p3.title = "To Danya, Especially";
    c5p3.fen = 'rnb1kbnr/ppp1pppp/8/8/8/8/P1PP1PPP/RNBQKBNR w KQkq - 0 3';
    c5.pages = [c5p1,c5p2,c5p3];

    book.chapters = [c1,c2,c3,c4,c5];

    let book2 = new Book(studyId);
    book2.title = "Other Things";
    book2.isDirty = true;
    let chapter = new Chapter(book2.id);
    chapter.title = "Chapter 1";
    chapter.isDirty = true;
    let page = new Page(chapter.id);
    page.title = "pg 1";
    page.isDirty = true;
    let page2 = new Page(chapter.id);
    page2.title = "pg 2";
    page2.isDirty = true;
    chapter.pages = [page,page2];
    book2.chapters = [chapter];



    let books = [book,book2];

    books.forEach((b,bi) => {
      b.order = bi;
      b.chapters.forEach((c,ci) => {
        c.order = ci;
        c.pages.forEach((p,pi) => {
          p.order = pi;
        });
      });
    });

    return books;
  }

  public saveBooks(books: Book[]){
    let dirtyBooks: Book[] = [];
    let dirtyChapters: Chapter[] = [];
    let dirtyPages: Page[] = [];

    books.forEach(b => {
      if(b.isDirty){
        dirtyBooks.push(b);
      }
      b.chapters.forEach(c => {
        if(c.isDirty){
          dirtyChapters.push(c);
        }
        c.pages.forEach(p => {
          if(p.isDirty){
            dirtyPages.push(p);
          }
        });
      });
    });

    var tasks = dirtyBooks.map(b => this.saveBook(b)).concat(
          dirtyChapters.map(c => this.saveChapter(c))
        ).concat(
          dirtyPages.map(p => this.savePage(p))
        );
      tasks.forEach(t => {
          t.subscribe({
              error : (e) => console.error('Error saving book:', e)
            }
          );
      });
      return forkJoin(tasks);
  }

  public saveBook(book: Book){
    return this.http.post<void>(`${this.api}/book`, book).pipe(finalize(() => {
            book.isDirty = false;
        }));
  }

  public saveChapter(chapter: Chapter){
    return this.http.post<void>(`${this.api}/book/chapter`, chapter).pipe(finalize(() => {
        chapter.isDirty = false;
    }));
  }

  public savePage(page: Page){
    return this.http.post<void>(`${this.api}/book/chapter/page`, page).pipe(finalize(() => {
        page.isDirty = false;
    }));
  }

  public createClub(title: string, description: string) {
    return this.http.post<{name: string, description: string}>(this.api,{name: title, description});
  }

  public deleteBook(id: string){
    return this.http.delete<void>(`${this.api}/book/${id}`);
  }

  public deleteChapter(id: string){
    return this.http.delete<void>(`${this.api}/book/chapter/${id}`);
  }

  public deletePage(id: string){
    return this.http.delete<void>(`${this.api}/book/chapter/page/${id}`);
  }
}