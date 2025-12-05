import { Component, Inject, OnDestroy  } from '@angular/core';
import { ClubService } from '../../../services/club.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Book, Chapter, Move, MoveData, Page, Study } from '../../../chess-logic/models';
import { FENConverter } from '../../../chess-logic/FENConverter';
import { DrawingService } from '../../drawing/drawing.service';
import { Subject, takeUntil } from 'rxjs';
import { BookService } from '../../../services/book.service';

@Component({
  selector: 'app-book-page',
  templateUrl: './book-page.component.html',
  styleUrls: ['./book-page.component.css']
})
export class BookPageComponent implements OnDestroy {
  study: Study | null = null;
  book: Book | null = null;
  chapter: Chapter | null = null;
  page: Page = new Page('');
  edit: boolean = false;
  boardView: MoveData | null = null;
  editing = true;
  fastForward = false;
  hide = false;
  destroy$ = new Subject<void>();
  constructor(private dialogRef: MatDialogRef<BookPageComponent>, 
    @Inject(MAT_DIALOG_DATA) public data: any, 
    private drawingService: DrawingService,
    private bookService: BookService){
    this.book = data.book;
    this.chapter = data.chapter;
    this.page = data.page;
    this.study = data.study;
    this.fastForward = this.page?.fastForward ?? false;
    this.hide = this.page?.hide ?? false;
    if(this.study){
      let move = new Move();
      move.name = this.page?.title ?? '';
      move.fen = this.page?.fen ?? FENConverter.initalPosition;
      this.boardView = {
        studyId: this.study.id,
        studyTitle: this.study.title,
        move: move,
        source: 'repertoire-menu',
        direction: 'preview',
        player: this.study.perspective,
        extra: {}
      }

      this.drawingService.setCanvas("book-page-canvas", .6)
        .then(() => {
          
          this.drawingService.setDrawData(this.page?.plans ?? '');
          this.drawingService.draw();
          
          this.drawingService.drawData$.pipe(takeUntil(this.destroy$)).subscribe((t) => {
            if(this.page.plans != t){
              this.page.isDirty = true;
            }
            console.log('subscriber!!');
            this.page.plans = t;
          });
        });
    }
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  save(){
    if(this.book?.isDirty){
      this.bookService.saveBook(this.book).subscribe();
    }

    if(this.chapter?.isDirty){
      this.bookService.saveChapter(this.chapter).subscribe();
    }

    if(this.page.isDirty){
      this.bookService.savePage(this.page).subscribe();
    }
  }

  toggleHide(){
    this.hide = !this.hide;
    if(this.page){
      this.page.isDirty = true;
      this.page.hide = this.hide;
      console.log(this.hide)
    }
  }

  canSave(){
    return (this.book?.isDirty  ?? false) || (this.chapter?.isDirty ?? false) || (this.page.isDirty);
  }

  toggleFastForward(){
    this.fastForward = !this.fastForward;
    if(this.page){
      this.page.isDirty = true;
      this.page.fastForward = this.fastForward;
    }
  }

  toggleEdit(){
    this.editing = !this.editing;
  }

  login(){

  }
  cancel(){
    this.dialogRef.close();
  }
}
