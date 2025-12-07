import { Component } from "@angular/core";
import { StudyNavigationService } from "../study-navigation/study-navigation.service";
import { Book, Chapter, Page, Study, UpdateType } from "../../chess-logic/models";
import { CdkDragEnd, CdkDragMove } from "@angular/cdk/drag-drop";
import { BookService } from "../../services/book.service";
import { MatDialog } from "@angular/material/dialog";
import { BookPageComponent } from "../dialogs/book-page/book-page.component";

interface BookNav {
    book: Book;
    expand: boolean;
}

@Component({
  selector: 'app-study-lecture',
  templateUrl: './study-lecture.component.html',
  styleUrls: ['./study-lecture.component.css']
})
export class StudyLecture {
    books: BookNav[] = [];
    chapterExpands: string[] = [];
    edit: boolean = false;
    isDragging = false;
    studyTitle: string = "";
    constructor(private studyNavService: StudyNavigationService, private bookService: BookService, private dialog: MatDialog){
        this.loadChapters();
        this.studyNavService.updates$.subscribe(u => {
            let study = this.studyNavService.getStudy();
            if(study){
                this.studyTitle = study.title ?? '';
            }
            if(u == UpdateType.NavToLectureHome){
                this.books = [];
                this.loadChapters();
            }
        });
    }

    loadChapters(){
        let books = this.studyNavService.getBook();
        let bookExpands = this.books.map(b => <any>{expand: b.expand, id: b.book.id});
        this.books = books.map(b => <BookNav>{book:b, expand:false});
        this.books.forEach(b => {
            let bookExpand = bookExpands.filter(be => be.id == b.book.id)[0];
            if(bookExpand){
                b.expand = bookExpand.expand;
            }
        });
        this.renumber();
    }

    addBook(){
        let study = this.studyNavService.getStudy();
        if(study?.id){
            let book = new Book(study.id)
            book.isDirty = true;
            book.title = "Book " + (this.books.length + 1);
            book.order = this.books.length;
            this.books.push(<BookNav>{book:book, expand: true});
            study.books = this.books.map(b => b.book);
        }
    }

    addChapter(book: Book){
        let chapter = new Chapter(book.id);
        chapter.isDirty = true;
        chapter.title = "Chapter " + (book.chapters.length + 1);
        chapter.order = book.chapters.length;
        
        book.chapters.push(chapter);

        this.books.forEach(b => {
            if(b.book.id == book.id){
                b.expand = true;
            }
        });
    }

    addPage(chapter: Chapter){
        let page = new Page(chapter.id);
        page.isDirty = true;
        page.title = "Page " + (chapter.pages.length + 1);
        page.order = chapter.pages.length;
        
        chapter.pages.push(page);

        if(!this.chapterExpands.includes(chapter.id)){
            this.chapterExpands.push(chapter.id);
        }
    }

    all(){
        let any = this.books.some(b => b.expand || b.book.chapters.some(c => this.chapterExpands.includes(c.id)));
        if(any){
            this.books.forEach(b => b.expand = false);
            this.chapterExpands = [];
        }else{
            this.books.forEach(b => {
                b.expand = true;
                b.book.chapters.forEach(c => {
                    this.chapterExpands.push(c.id);
                });
            })
        }
    }

    calculateId(b:number,c:number,p:number){
        if(b >= 0){
            return `page_${b}_${c}_${p}`;
        }
        if(c >= 0){
            return `chapter_${b}_${c}`;
        }
        if(b >= 0){
            return `book_${b}`;
        }

        return 'none';
    }

    calculateIndexes(id: string){
        let parts = id.split("_");
        let indeces = <IndexHolder>{
            b: parseInt(parts[1]),
            c: parseInt(parts[2]) ?? -1,
            p: parseInt(parts[3]) ?? -1
        };

        if(Number.isNaN(indeces.p)){
            indeces.p = -1;
        }
        if(Number.isNaN(indeces.c)){
            indeces.c = -1;
        }
        if(Number.isNaN(indeces.b)){
            indeces.b = -1;
        }

        return indeces;
    }
    
    canSave(){
        return this.books.some(b => b.book.isDirty || 
            b.book.chapters.some(c => c.isDirty || c.pages.some(p => p.isDirty))
        );
    }

    chapterIsExpanded(chapter: Chapter){
        return this.chapterExpands.includes(chapter.id);
    }

    clearDragClasses(){
        this.books.forEach((b, bi) => {
            let bookId = `book_${bi}`;
            const targetBook = document.getElementById(bookId);
            if(targetBook && targetBook.classList.contains("targeted")){
                targetBook.classList.remove('targeted');
            }

            b.book.chapters.forEach((c, ci) => {
                let chapterId = `chapter_${bi}_${ci}`;
                const targetChapter = document.getElementById(chapterId);
                if(targetChapter && targetChapter.classList.contains("targeted")){
                    targetChapter.classList.remove('targeted');
                }
                c.pages.forEach((p, pi) => {
                    let pageId = `page_${bi}_${ci}_${pi}`;
                    const targetPage = document.getElementById(pageId);
                    if(targetPage && targetPage.classList.contains("targeted")){
                        targetPage.classList.remove('targeted');
                    }
                });
            });
        });
    }

    closeChapter(chapter: Chapter){
        this.chapterExpands = this.chapterExpands.filter(c => c != chapter.id);
    }

    deleteBook(book:BookNav){
        let study = this.studyNavService.getStudy();
        if(study?.books){
            study.books = study.books?.filter(b => b.id != book.book.id);
            this.loadChapters();
        }

        this.bookService.deleteBook(book.book.id).subscribe();
    }

    deleteChapter(book: BookNav, chapter: Chapter){
        if(book && chapter){
            book.book.chapters = book.book.chapters.filter(c => c.id != chapter.id);
            this.chapterExpands = this.chapterExpands.filter(c => c != chapter.id);
        }
        //this.loadChapters();
        this.bookService.deleteChapter(chapter.id).subscribe();
    }
    
    deletePage(chapter: Chapter, page: Page){
        if(chapter && page){
            chapter.pages = chapter.pages.filter(p => p.id != page.id);
        }
        //this.loadChapters();
        this.bookService.deletePage(page.id).subscribe();
    }
    
    private bookDragging: Book | null = null;
    dragBook($event: CdkDragMove, b: number){
        this.isDragging = true;
        this.bookDragging = this.books[b].book;
        $event.source.element.nativeElement.classList.add('dragging');
        let id = `book_${b}`;
        const rect = document.getElementById(id)?.getBoundingClientRect();
        const y = ((rect?.bottom ?? 1) + (rect?.top ?? 1)) / 2;

        this.books.forEach((b, bi) => {
            let targetBookId = `book_${bi}`;
            if(targetBookId == id){
                return;
            }
            var module = document.getElementById("module");
            if(module){
                
                const mrect = module.getBoundingClientRect();
                const mTop = mrect.top;
                const mBot = mrect.bottom;
                const my = (mTop+mBot) / 2;

                if(y > mTop && y < mBot){
                    module.classList.add('targeted');
                }else{
                    module.classList.remove('targeted');
                }
            }
            const targetBook = document.getElementById(targetBookId);
            if(targetBook){
                const brect = targetBook.getBoundingClientRect();
                const bTop = brect.top;
                const bBot = brect.bottom;
                const by = (bTop+bBot) / 2;

                if(y > bTop && y < bBot){
                    targetBook.classList.add('targeted');
                }else{
                    targetBook.classList.remove('targeted');
                }
            }
        });
    }

    private chapterDragging: Chapter | null = null;
    dragChapter($event: CdkDragMove, b: number, c: number){
        this.isDragging = true;
        this.chapterDragging = this.books[b].book.chapters[c];
        $event.source.element.nativeElement.classList.add('dragging');
        let id = `chapter_${b}_${c}`;
        const rect = document.getElementById(id)?.getBoundingClientRect();
        const y = ((rect?.bottom ?? 1) + (rect?.top ?? 1)) / 2;

        this.books.forEach((b, bi) => {
            let targetBookId = `book_${bi}`;
            const targetBook = document.getElementById(targetBookId);
            if(targetBook){
                const brect = targetBook.getBoundingClientRect();
                const bTop = brect.top;
                const bBot = brect.bottom;
                const by = (bTop+bBot) / 2;

                if(y > bTop && y < bBot){
                    targetBook.classList.add('targeted');
                }else{
                    targetBook.classList.remove('targeted');
                }
            }

            b.book.chapters.forEach((c, ci) => {
                let targetChapterId = `chapter_${bi}_${ci}`;
                if(targetChapterId == id){
                    return;
                }
                const targetChapter = document.getElementById(targetChapterId);
                if(targetChapter){
                    const crect = targetChapter.getBoundingClientRect();
                    const cTop = crect.top;
                    const cBot = crect.bottom;
                    const cy = (cTop+cBot) / 2;

                    if(y > cTop && y < cBot){
                        targetChapter.classList.add('targeted');
                    }else{
                        targetChapter.classList.remove('targeted');
                    }
                }
            });
        });
    }

    dragPage($event: CdkDragMove){
        this.isDragging = true;
        const rect = $event.source.element.nativeElement.getBoundingClientRect();
        const y = (rect.bottom + rect.top) / 2;
        const id = $event.source.element.nativeElement.id;
        $event.source.element.nativeElement.classList.add('dragging');
        
        this.books.forEach((b, bi) => {
            b.book.chapters.forEach((c, ci) => {
                let targetChapterId = `chapter_${bi}_${ci}`;
                const targetChapter = document.getElementById(targetChapterId);
                if(targetChapter){
                    const crect = targetChapter.getBoundingClientRect();
                    const cTop = crect.top;
                    const cBot = crect.bottom;
                    const cy = (cTop+cBot) / 2;

                    if(y > cTop && y < cBot){
                        targetChapter.classList.add('targeted');
                    }else{
                        targetChapter.classList.remove('targeted');
                    }
                }
                
                c.pages.forEach((p, pi) => {
                    let targetPageId = `page_${bi}_${ci}_${pi}`;
                    if(targetPageId == id){
                        return;
                    }
                    const targetPage = document.getElementById(targetPageId);
                    if(targetPage){
                        const prect = targetPage.getBoundingClientRect();
                        const pTop = prect.top;
                        const pBot = prect.bottom;
                        const py = (pTop+pBot) / 2;

                        if(y > pTop && y < pBot){
                            targetPage.classList.add('targeted');
                        }else{
                            targetPage.classList.remove('targeted');
                        }
                    }
                });
            });
        });
    }

    openBook(book: BookNav){
        // if(book.book.id == this.bookDragging?.id){
        //     return;
        // }
        book.expand = true;
    }
    
    closeBook(book: BookNav){
        // if(book.book.id == this.bookDragging?.id){
        //     return;
        // }
        if(book.book.chapters.some(c => this.chapterIsExpanded(c))){
            this.chapterExpands = [];
        }
        book.expand = false;
    }

    filterHidden(pages: Page[]){
        return pages.filter(p => !p.hide || this.edit);
    }

    finishDragBook($event: CdkDragEnd, b:number){
        $event.source.reset();
        this.isDragging = false;

        const id = this.calculateId(b,-1,-1);
        const indeces = this.calculateIndexes(id);

        let module = document.getElementById("module");
        if(module && module.classList.contains("targeted")){
            this.swap(indeces, this.calculateIndexes("module"));
        }

        this.books.forEach((b, bi) => {
            let bookId = `book_${bi}`;
            const targetBook = document.getElementById(bookId);
            if(targetBook && targetBook.classList.contains("targeted")){
                this.swap(indeces, this.calculateIndexes(bookId));
            }
        });

        setTimeout(() => { this.bookDragging = null; }, 50);
        this.clearDragClasses();
    }

    finishDragChapter($event: CdkDragEnd, b: number, c: number){
        $event.source.reset();
        this.isDragging = false;

        const id = this.calculateId(b,c,-1);
        const indeces = this.calculateIndexes(id);
        
        this.books.forEach((b, bi) => {
            let bookId = `book_${bi}`;
            const targetBook = document.getElementById(bookId);
            if(targetBook && targetBook.classList.contains("targeted")){
                this.swap(indeces, this.calculateIndexes(bookId));
            }
            
            b.book.chapters.forEach((c, ci) => {
                let chapterId = `chapter_${bi}_${ci}`;
                const targetChapter = document.getElementById(chapterId);
                if(targetChapter && targetChapter.classList.contains("targeted")){
                    this.swap(indeces, this.calculateIndexes(chapterId));
                }
            });
        });

        setTimeout(() => { this.chapterDragging = null; }, 50);
        this.clearDragClasses();
    }

    finnishDragPage($event: CdkDragEnd){
        $event.source.reset();
        this.isDragging = false;
        $event.source.element.nativeElement.classList.remove('dragging');
        const id = $event.source.element.nativeElement.id;
        const indeces = this.calculateIndexes(id);
        
        this.books.forEach((b, bi) => {
            b.book.chapters.forEach((c, ci) => {
                let chapterId = `chapter_${bi}_${ci}`;
                const targetChapter = document.getElementById(chapterId);
                if(targetChapter && targetChapter.classList.contains("targeted")){
                    this.swap(indeces, this.calculateIndexes(chapterId));
                }
                c.pages.forEach((p, pi) => {
                    let pageId = `page_${bi}_${ci}_${pi}`;
                    const targetPage = document.getElementById(pageId);
                    if(targetPage && targetPage.classList.contains("targeted")){
                        this.swap(indeces, this.calculateIndexes(pageId));
                    }
                });
            });
        });

        this.clearDragClasses();
    }

    openChapter(chapter:Chapter){
        if(!this.chapterExpands.includes(chapter.id)){
            this.chapterExpands.push(chapter.id);
        }
    }

    reviewBook(book: Book){
        let chapter = book.chapters[0];
        let page = chapter.pages[0];
        this.dialog.open(BookPageComponent, {data: { book, chapter, page, study: this.studyNavService.getStudy() }});
    }

    reviewChapter(book: Book, chapter: Chapter){
        let page = chapter.pages[0];
        this.dialog.open(BookPageComponent, {data: { book, chapter, page, study: this.studyNavService.getStudy() }});
    }

    reviewPage(book: Book, chapter: Chapter, page: Page){
        this.dialog.open(BookPageComponent, {data: { book, chapter, page, study: this.studyNavService.getStudy() }});
    }

    editPage(book: Book, chapter: Chapter, page: Page){
        this.dialog.open(BookPageComponent, {data: { book, chapter, page, study: this.studyNavService.getStudy(), editing: true }});
    }

    renumber(){
        this.books.forEach((book,b)=> {
            if(book.book.order != b){
                book.book.isDirty = true;
            }
            book.book.order = b;
            book.book.chapters.forEach((chapter,c)=>{
                if(chapter.order != c){
                    chapter.isDirty = true;
                }
                chapter.order = c;
                chapter.pages.forEach((page,p)=>{
                    if(page.order != p){
                        page.isDirty = true;
                    }
                    page.order = p;
                });
            });
        });
    }

    save(){
        this.renumber();
        this.bookService.saveBooks(this.books.map(b => b.book));
    }

    swap(from: IndexHolder, to: IndexHolder){
        if(from.p >= 0){
            this.swapPages(from,to);
        }else if(from.c >=0) {
            this.swapChapters(from,to);
        }else if(from.b >= 0){
            this.swapBooks(from,to);
        }
        this.renumber();
    }

    swapBooks(from: IndexHolder, to: IndexHolder){
        let fromBook = this.books[from.b];

        let firstHalf = this.books.filter((b,i) => i <= to.b && b.book.id != fromBook.book.id);
        let secondHalf = this.books.filter((b,i) => i > to.b  && b.book.id != fromBook.book.id);
        this.books = this.books.filter(b => b.book.id != fromBook.book.id);

        if(fromBook.book.order != firstHalf.length){
            fromBook.book.isDirty = true;
        }
        fromBook.book.order = firstHalf.length;

        this.books = firstHalf.concat([fromBook]).concat(secondHalf);

        this.books.forEach((b,i)=>{
            if(b.book.order != i){
                b.book.isDirty = true;
            }
            b.book.order = i;
        });
    }

    swapChapters(from: IndexHolder, to: IndexHolder){
        let fromBook = this.books[from.b].book;
        let chapter = fromBook.chapters[from.c];
        let toBook = this.books[to.b];

        let firstHalf = toBook.book.chapters.filter((c,i) => i <= to.c && c.id != chapter.id);
        let secondHalf = toBook.book.chapters.filter((c,i) => i > to.c && c.id != chapter.id);
        fromBook.chapters = fromBook.chapters.filter(c => c.id != chapter.id);

        toBook.book.chapters = firstHalf.concat([chapter]).concat(secondHalf);
        chapter.bookId = toBook.book.id;
        if(chapter.order != firstHalf.length || chapter.bookId != fromBook.id){
            chapter.isDirty = true;
        }
        chapter.order = firstHalf.length;

        firstHalf.forEach((p,i) => {
            if(p.order != i){
                p.isDirty = true;
            }
            p.order = i;
        });
        secondHalf.forEach((p,i) => {
            let newIndex = firstHalf.length + 1 + i;
            if(p.order != newIndex){
                p.isDirty = true;
            }
            p.order = newIndex;
        });

        fromBook.chapters.forEach((p,i)=>{
            if(p.order != i){
                p.isDirty = true;
            }
            p.order = i;
        });

        this.openBook(toBook);
    }

    swapPages(from: IndexHolder, to: IndexHolder){
        let page = this.books[from.b].book.chapters[from.c].pages[from.p];
        let toBook = this.books[to.b].book;
        let toChapter = toBook.chapters[to.c];
        let firstHalf = toChapter.pages.filter((p,i) => i <= to.p && p.id != page.id);
        let secondHalf = toChapter.pages.filter((p, i)=> i > to.p && p.id != page.id);
        let fromChapter = this.books[from.b].book.chapters[from.c];
        fromChapter.pages = fromChapter.pages.filter(p => p.id != page.id);

        toChapter.pages = firstHalf.concat([page]).concat(secondHalf);
        page.chapterId = toChapter.id;
        if(page.order != firstHalf.length || page.chapterId != fromChapter.id){
            page.isDirty = true;
        }
        page.order = firstHalf.length;

        firstHalf.forEach((p,i) => {
            if(p.order != i){
                p.isDirty = true;
            }
            p.order = i;
        });
        secondHalf.forEach((p,i) => {
            let newIndex = firstHalf.length + 1 + i;
            if(p.order != newIndex){
                p.isDirty = true;
            }
            p.order = newIndex;
        });

        fromChapter.pages.forEach((p,i)=>{
            if(p.order != i){
                p.isDirty = true;
            }
            p.order = i;
        });

        this.openChapter(toChapter);
    }

    toggleEdit(){
        this.edit = !this.edit;
    }
}
interface IndexHolder {
    b: number;
    c: number;
    p: number;
}
