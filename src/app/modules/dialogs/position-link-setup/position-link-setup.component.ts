import { Component, Inject  } from '@angular/core';
import { ClubService } from '../../../services/club.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { Book, Chapter, Color, Page, Position, Study } from '../../../chess-logic/models';
import { BookPageComponent } from '../book-page/book-page.component';
import { StudyNavigationService } from '../../study-navigation/study-navigation.service';

@Component({
  selector: 'app-position-link-setup',
  templateUrl: './position-link-setup.component.html',
  styleUrls: ['./position-link-setup.component.css']
})
export class PositionLinkSetupComponent {
  studyBooks: Book[] = [];
  study: Study | null = null;
  book: Book | null = null;
  chapter: Chapter | null = null;
  page: Page | null = null;
  position: Position | null = null;
  link: boolean = true;

  newBook: Book;
  newChapter: Chapter;
  newPage: Page;
  
  constructor(private dialog: MatDialog, @Inject(MAT_DIALOG_DATA) public data: any, private studyNavService: StudyNavigationService){
    this.study = this.studyNavService.getStudy();
    this.newBook = new Book(this.study?.id ?? '');
    this.newBook.title = '[New Book]';
    this.newChapter = new Chapter(this.newBook.id);
    this.newChapter.title = '[New Chapter]';
    this.newPage = new Page(this.newChapter.id);
    this.newPage.title = '[New Page]';
    if(this.study){
      this.studyBooks = this.study.books ?? [];
    }
    if(data.position){
      this.position = data.position;
    }
    if(data.link != undefined){
      this.link = data.link;
      if(!this.link){
        this.page = this.newPage;
      }
    }
  }

  back(){
    if(this.page){
      this.page = null;
    }else{
      if(this.chapter){
        this.chapter = null;
      }else{
        this.book = null;
      }
    }
  }

  test(){
    console.log(this.book?.id, this.chapter?.id, this.page?.id)
  }

  selectedNewBook(){
    return this.book?.id == this.newBook.id;
  }

  selectedNewChapter(){
    return this.chapter?.id == this.newChapter.id;
  }

  selectedNewPage(){
    return this.page?.id == this.newPage.id;
  }

  submit(){
    if(this.book?.id == this.newBook.id){
      let study = this.studyNavService.getStudy();
      if(study?.books){
        this.newBook.title = `Book ${study.books.length + 1}`;
        this.newBook.order = study.books.length - 1;
        this.newBook.isDirty = true;
        this.book = this.newBook;
        study.books.push(this.book);
      }
    }
    
    if(this.chapter?.id == this.newChapter.id){
        this.newChapter.bookId = this.book?.id ?? '';
        this.newChapter.title = `Chapter ${(this.book?.chapters.length ?? 0) + 1}`;
        this.newChapter.order = (this.book?.chapters.length ?? 1) ;
        this.newChapter.isDirty = true;
        this.newChapter.bookId
        
        if(this.chapter && this.book){
          this.book.chapters.push(this.chapter);
        }
    }

    if(this.book && this.chapter && this.page?.id == this.newPage.id){

      this.newPage.chapterId = this.chapter.id;
      this.newPage.order = this.chapter.pages.length; 
      this.newPage.isDirty = true;
      this.newPage.title = `Page ${this.page.order + 1}`;
      this.newPage.whitePerspective = this.study?.perspective == Color.White;
      
      if(this.position){
        this.newPage.from = this.position.move?.from ?? '';
        this.newPage.to = this.position.move?.to ?? '';
        this.newPage.fen = this.position.move?.fen ?? ''
      }

      this.chapter.pages.push(this.page);
    }
      if(this.position && this.page){
        
        if(this.link){
          this.position.link = this.page.id;
          this.position.isDirty = true;
        }
      }
      if(this.page?.id == this.newPage.id){
        console.log('open')
        this.dialog.open(BookPageComponent, {data: { 
          book: this.book, 
          chapter: this.chapter, 
          page: this.page, study: 
          this.study, 
          editing: true 
        }});
      }
  }

  cancel(){

  }
}
