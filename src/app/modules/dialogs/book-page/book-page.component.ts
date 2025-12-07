import { Component, ElementRef, Inject, OnDestroy, ViewChild  } from '@angular/core';
import { ClubService } from '../../../services/club.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Book, CastleState, Chapter, Color, FENChar, Move, MoveData, Page, pieceImagePaths, Study } from '../../../chess-logic/models';
import { FENConverter } from '../../../chess-logic/FENConverter';
import { Subject, takeUntil } from 'rxjs';
import { BookService } from '../../../services/book.service';
import { CdkDragEnd, CdkDragStart } from '@angular/cdk/drag-drop';
import { Coord } from '../../chess-board/external-board-control.service';
import { StudyNavigationComponent } from '../../study-navigation/study-navigation.component';
import { StudyNavigationService } from '../../study-navigation/study-navigation.service';
import { Kanvas } from '../../drawing/drawing-controls.component';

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
  editing = false;
  fastForward = false;
  hide = false;
  destroy$ = new Subject<void>();
  kanvas: Kanvas;

  //editing fields
  
  public pieceImagePaths = pieceImagePaths;
    @ViewChild('chessBoard') chessBoardElement: any;
    draggingPieceFromBoard = false;
    whiteLongCastle = true;
    whiteShortCastle = true;
    blackLongCastle = true;
    blackShortCastle = true;
    whiteTurn = true;
    lastSelected = FENChar.WhitePawn;
    fen = '';
    fromX = -1;
    fromY = -1;
    toX = -1;
    toY = -1;

    enPassant: (null | Coord) = null;
    flipMode = true;
    public chessBoardView: (FENChar | null)[][] = new Array(8).fill(Array(8).fill(null));
    public blackPieces: FENChar[] = [
        FENChar.BlackPawn,
        FENChar.BlackKnight,
        FENChar.BlackBishop,
        FENChar.BlackRook,
        FENChar.BlackQueen,
        FENChar.BlackKing
    ];
    
    public whitePieces: FENChar[] = [
        FENChar.WhitePawn,
        FENChar.WhiteKnight,
        FENChar.WhiteBishop,
        FENChar.WhiteRook,
        FENChar.WhiteQueen,
        FENChar.WhiteKing
    ];
    whiteKing = FENChar.WhiteKing;
    blackKing = FENChar.BlackKing;


  constructor(private dialogRef: MatDialogRef<BookPageComponent>, 
    @Inject(MAT_DIALOG_DATA) public data: any, 
    private bookService: BookService,
    private studyNavService: StudyNavigationService){
      this.kanvas = new Kanvas("book-page-canvas", .6, this.flipMode);
      this.loadContext(data);
  }

  loadContext(data: any){
    this.data = data;
    this.book = data.book;
    this.chapter = data.chapter;
    this.page = data.page;
    this.study = this.studyNavService.getStudy();
    this.fastForward = this.page?.fastForward ?? false;
    this.hide = this.page?.hide ?? false;
    if(this.study){
      if(this.page.from && this.page.from != ''){
        this.fromX = 'abcdefgh'.indexOf(this.page.from[0]);
        this.fromY = parseInt(this.page.from[1]) - 1;
      }else{
        this.fromX = -1;
        this.fromY = -1;
      }
      if(this.page.to && this.page.to != ''){
        this.toX = 'abcdefgh'.indexOf(this.page.to[0]);
        this.toY = parseInt(this.page.to[1]) - 1;
      }else{
        this.toX = -1;
        this.toY = -1;
      }

      if(data.editing != undefined){
        this.editing = data.editing;
      }

      this.fen = this.page.fen;
      this.loadFromFEN();
      this.flipMode = !this.page.whitePerspective;
      this.kanvas.openKanvas()
        .then(() => {
          this.kanvas.setInvertedOrientation(this.flipMode);
          this.kanvas.setDrawData(this.page?.plans ?? '');
          this.kanvas.draw();
          
          // this.kanvas.drawData$.pipe(takeUntil(this.destroy$)).subscribe((t) => {
          //   if(this.page.plans != t){
          //     this.page.isDirty = true;
          //   }
          //   this.page.plans = t;
          // });
        });
    }
  }

  back(){
    
    let books = this.studyNavService.getStudy()?.books ?? [];
    let nextChapter = this.chapter?.order ?? 0;
    let nextBook = this.book?.order ?? 0
    let nextPage = this.page.order - 1;
    if(nextPage < 0){
      nextChapter -= 1;
    }
    if(nextChapter < 0){
      nextBook -= 1;
    }
    if(nextBook < 0){
      return;
    }
    if(nextChapter < 0){
      nextChapter = books[nextBook].chapters.length - 1;
    }
    if(nextPage < 0){
      nextPage = books[nextBook].chapters[nextChapter].pages.length - 1;
    }
    let data = <any>{
        book: books[nextBook],
        chapter: books[nextBook].chapters[nextChapter],
        page: books[nextBook].chapters[nextChapter].pages[nextPage],
        study: this.study,
        editing: this.editing
    };

    this.loadContext(data);
  }
  next(){
    let books = this.studyNavService.getStudy()?.books ?? [];
    let nextChapter = this.chapter?.order ?? 0;
    let nextBook = this.book?.order ?? 0
    let nextPage = this.page.order + 1;
    if(nextPage >= (this.chapter?.pages.length ?? 0)){
      nextPage = 0;
      nextChapter += 1;
    }
    if(nextChapter >= (this.book?.chapters.length ?? 0)){
      nextChapter = 0;
      nextBook += 1;
    }
    if(nextBook >= books.length){
      return;
    }
    let data = <any>{
        book: books[nextBook],
        chapter: books[nextBook].chapters[nextChapter],
        page: books[nextBook].chapters[nextChapter].pages[nextPage],
        study: this.study,
        editing: this.editing
    };

    this.loadContext(data);
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.kanvas.clear();
    this.kanvas.clearStage();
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

  isLastMove(x:number,y:number){
    return (this.fromX == x && this.fromY == y )|| (this.toX == x && this.toY == y);
  }

  toggleHide(){
    this.hide = !this.hide;
    if(this.page){
      this.page.isDirty = true;
      this.page.hide = this.hide;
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


  //board editing


    flipBoard() {
        this.flipMode = !this.flipMode;
        this.kanvas.clear();
        this.kanvas.setInvertedOrientation(this.flipMode);
        this.kanvas.draw();
        this.page.whitePerspective = !this.flipMode;
        this.page.isDirty = true;
    }

    onDraw = () => {
      if(this.kanvas.drawData != this.page.plans){
        this.page.isDirty = true;
        this.page.plans = this.kanvas.drawData;
      }
    }

    reset() {
      this.page.plans = '';
      this.kanvas.clear();
        this.chessBoardView = [
            [FENChar.BlackRook, FENChar.BlackKnight,FENChar.BlackBishop,FENChar.BlackQueen,
                FENChar.BlackKing,FENChar.BlackBishop,FENChar.BlackKnight,FENChar.BlackRook],
            [FENChar.BlackPawn,FENChar.BlackPawn,FENChar.BlackPawn,FENChar.BlackPawn,
                FENChar.BlackPawn,FENChar.BlackPawn,FENChar.BlackPawn,FENChar.BlackPawn],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [FENChar.WhitePawn,FENChar.WhitePawn,FENChar.WhitePawn,FENChar.WhitePawn,
                FENChar.WhitePawn,FENChar.WhitePawn,FENChar.WhitePawn,FENChar.WhitePawn],
            [FENChar.WhiteRook,FENChar.WhiteKnight,FENChar.WhiteBishop,FENChar.WhiteQueen,
                FENChar.WhiteKing,FENChar.WhiteBishop,FENChar.WhiteKnight,FENChar.WhiteRook]
        ];
        this.blackShortCastle = true;
        this.blackLongCastle = true;
        this.whiteShortCastle = true;
        this.whiteLongCastle = true;
        this.whiteTurn = true;

        this.updateFEN();
    }

    clear() {
      this.page.plans = '';
      this.kanvas.clear();
        this.chessBoardView = [
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null]
        ];
        this.blackShortCastle = false;
        this.blackLongCastle = false;
        this.whiteShortCastle = false;
        this.whiteLongCastle = false;
        this.updateFEN();
    }

    select(piece: FENChar){
        this.lastSelected = piece;
    }

    setWhiteTurn(b: boolean){
        this.whiteTurn = b;
        this.updateFEN();
    }

    updateFEN(){
        let fenConvert = new FENConverter();
        let castleState = new CastleState();
        castleState.blackKingSide = this.blackShortCastle;
        castleState.blackQueenSide = this.blackLongCastle;
        castleState.whiteKingSide = this.whiteShortCastle;
        castleState.whiteQueenSide = this.whiteLongCastle;

        let pieces = this.chessBoardView.map(row => row.map(square => square == null ? null : FENConverter.FENCharToPiece(square)));
        this.fen = fenConvert.convertBoardToFEN(
            pieces, 
            this.whiteTurn ? Color.White : Color.Black,
            undefined,1, 1,
            castleState,
            this.enPassant ?? undefined);
        if(this.page.fen != this.fen){
          this.page.isDirty = true;
          this.page.fen = this.fen;
        }
    }

    isDoubleClicking = false;
    doubleClickX = -1;
    doubleClickY = -1;
    doubleClickDelete(x: number, y: number){
        if(!this.isEditingBoard()){
          return;
        }
        let piece = this.chessBoardView[y][x];
        if(this.flipMode){
          x = 7 - x;
        }else{
          y = 7 - y;
        }
        if(piece == FENChar.WhiteKing || piece == FENChar.BlackKing){
            return;
        }
        if(this.isDoubleClicking && this.doubleClickX == x && this.doubleClickY == y){
            if(this.chessBoardView[y][x] == null){
                if(this.lastSelected != FENChar.WhiteKing && this.lastSelected != FENChar.BlackKing)
                this.chessBoardView[y][x] = this.lastSelected;
            }else{
                this.chessBoardView[y][x] = null;
            }
            this.checkCastling();
            this.updateFEN();
        }else{
            this.isDoubleClicking = true;
            this.doubleClickX = x;
            this.doubleClickY = y;
            setTimeout(() => {
                this.isDoubleClicking = false;
            }, 500);
        }
    }

    startX = 0;
    startY = 0;
    x = 0;
    y = 0;
    xoff = 0;
    yoff = 0;
    onDragEnd($event: CdkDragEnd, piece: FENChar): void {
        let boardRect = this.chessBoardElement.nativeElement.getBoundingClientRect();
        let x = Math.floor((($event.dropPoint.x - boardRect.left) / ((boardRect.right-boardRect.left) / 8)));
        let y = Math.floor((($event.dropPoint.y - boardRect.top) / ((boardRect.right-boardRect.left) / 8)));
        if(this.flipMode){
          x = 7 - x;
        }else{
          y = 7 - y;
        }
        this.x = x;
        this.y = y;
        if((x < 0 || x > 7 || y < 0 || y > 7)){
            $event.source.reset();
            if(piece != FENChar.WhiteKing && piece != FENChar.BlackKing){
                this.chessBoardView[this.startY][this.startX] = null;
                this.updateFEN();
            }
            return;
        }
        $event.source.reset();
        
        if(!this.draggingPieceFromBoard && piece == FENChar.WhiteKing){
            let coord = this.findWhiteKing();
            this.chessBoardView[coord.y][coord.x] = null;
        }
        if(!this.draggingPieceFromBoard && piece == FENChar.BlackKing){
            let coord = this.findBlackKing();
            this.chessBoardView[coord.y][coord.x] = null;
        }

        this.chessBoardView[y][x] = piece;
        if(this.draggingPieceFromBoard){
            this.chessBoardView[this.startY][this.startX] = null;
        }



        this.handleEnPassant(piece);
        this.checkEnPassant(piece);

        this.checkCastling();

        this.updateFEN();
    }

    findWhiteKing(): Coord{
        let coord = { x: -1, y: -1};
        this.chessBoardView.forEach((r, i) => {
            r.forEach((c, j) => {
                if(this.chessBoardView[i][j] == FENChar.WhiteKing){
                    coord = { x: j, y: i};
                }
            })
        });
        return coord;
    }

    findBlackKing(): Coord{
        let coord = { x: -1, y: -1};
        this.chessBoardView.forEach((r, i) => {
            r.forEach((c, j) => {
                if(this.chessBoardView[i][j] == FENChar.BlackKing){
                    coord = { x: j, y: i};
                }
            })
        });
        return coord;
    }

    checkCastling(){
        if(this.chessBoardView[7][4] != FENChar.BlackKing){
                this.blackLongCastle = false;
                this.blackShortCastle = false;
        }
        if(this.chessBoardView[0][4] != FENChar.WhiteKing){
                this.whiteLongCastle = false;
                this.whiteShortCastle = false;
        }
        if(this.chessBoardView[7][0] != FENChar.BlackRook){
            this.blackLongCastle = false;
        }
        if(this.chessBoardView[7][7] != FENChar.BlackRook){
            this.blackShortCastle = false;
        }
        if(this.chessBoardView[0][0] != FENChar.WhiteRook){
            this.whiteLongCastle = false;
        }
        if(this.chessBoardView[0][7] != FENChar.WhiteRook){
            this.whiteShortCastle = false;
        }
    }

    abs(n: number){
      return Math.abs(n);
    }

    isEditingBoard(){
      let controls = document.getElementById("board-edit-tab");
      if(controls){
        return !!(
          controls.offsetWidth ||
          controls.offsetHeight ||
          controls.getClientRects().length
        );
      }

      return false;
    }
    
    handleEnPassant(piece: FENChar){
        if(this.enPassant == null || (piece != FENChar.BlackPawn && piece != FENChar.WhitePawn)
            || (this.y != this.enPassant.y || this.x != this.enPassant.x)){
            this.enPassant = null;
            return;
        }

        let yChange = this.startY - this.y;
        this.chessBoardView[this.y+yChange][this.x] = null;

        this.enPassant = null;
    }

    checkEnPassant(piece: FENChar){
      this.enPassant = null;
        if(piece != FENChar.BlackPawn && piece != FENChar.WhitePawn){
            this.enPassant = null;
            return;
        }

        let yChange =this.startY - this.y;
        if(Math.abs(yChange) == 2 && 
          this.x == this.startX &&
          this.chessBoardView[this.y + (yChange / 2)][this.x] == null && (
            (this.y == 4 && piece == FENChar.BlackPawn)|| 
            (this.y == 3 && piece == FENChar.WhitePawn))){
            this.enPassant = {x: this.x , y: this.y + (yChange / 2)}
        }else{
            this.enPassant = null;
        }
    }

    dragPieceFromBoard($event: CdkDragStart, b: boolean, x: number, y: number){
        this.draggingPieceFromBoard = b;
        if(this.flipMode){
          x = 7 - x;
        }else{
          y = 7 - y;
        }
        this.startX = x;
        this.startY = y;
    }

    loadFromFEN = () => {
          this.chessBoardView = [
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null],
                [null,null,null,null,null,null,null,null]
            ];
            let row = 7;
    
            let parts = this.fen.split(" ");
            
            this.whiteTurn = parts[1] == 'w';
    
            let position = parts[0].split('/');

            if(parts[3] != '-'){
              this.enPassant = {
                x: Math.abs('abcdefgh'.indexOf(parts[3][0]) ),
                y: parseInt(parts[3][1]) - 1
              }
            }
    
            this.blackShortCastle = parts[2].includes('k');
            this.blackLongCastle = parts[2].includes('q');
            this.whiteShortCastle = parts[2].includes('K');
            this.whiteLongCastle = parts[2].includes('Q');
    
            [...position].forEach((r, i) => {
                let piece: FENChar | null = null;
                let col = 0;
                [...r].forEach(c => {
                    piece = null;
                    switch(c){
                        case "p":
                            piece = FENChar.BlackPawn;
                            break;
                        case "n":
                            piece = FENChar.BlackKnight;
                            break;
                        case "b":
                            piece = FENChar.BlackBishop;
                            break;
                        case "r":
                            piece = FENChar.BlackRook;
                            break;
                        case "q":
                            piece = FENChar.BlackQueen;
                            break;
                        case "k":
                            piece = FENChar.BlackKing;
                            break;
                        case "P":
                            piece = FENChar.WhitePawn;
                            break;
                        case "N":
                            piece = FENChar.WhiteKnight;
                            break;
                        case "B":
                            piece = FENChar.WhiteBishop;
                            break;
                        case "R":
                            piece = FENChar.WhiteRook;
                            break;
                        case "Q":
                            piece = FENChar.WhiteQueen;
                            break;
                        case "K":
                            piece = FENChar.WhiteKing
                            break;
    
                    }
                    if(/\d+/.test(c)){
                        let n = Number(c);
                        for(let x = 0; x < n; x++){
                            this.chessBoardView[row][col] = piece;
                            col++;
                        }
                    }else{
                        this.chessBoardView[row][col] = piece;
                        col++;
                    }
                });
                row--;
            });
    }

    async copyFEN(){
        try {
            await navigator.clipboard.writeText(this.fen);
        } catch (err) {
            console.error("Failed to copy:", err);
        }
    }
}
