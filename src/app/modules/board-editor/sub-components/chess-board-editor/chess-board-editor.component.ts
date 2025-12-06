import { Component, ViewChild } from '@angular/core';
import { CastleState, Color, FENChar, pieceImagePaths } from '../../../../chess-logic/models';
import { CdkDragEnd, CdkDragStart } from '@angular/cdk/drag-drop';
import { Coord } from '../../../chess-board/external-board-control.service';
import { FENConverter } from '../../../../chess-logic/FENConverter';
import { Piece } from '../../../../chess-logic/pieces/piece';
import { Bishop } from '../../../../chess-logic/pieces/bishop';
import { King } from '../../../../chess-logic/pieces/king';
import { Knight } from '../../../../chess-logic/pieces/knight';
import { Pawn } from '../../../../chess-logic/pieces/pawn';
import { Queen } from '../../../../chess-logic/pieces/queen';
import { Rook } from '../../../../chess-logic/pieces/rook';
import { timeout } from 'rxjs';


@Component({
  selector: 'app-chess-board-editor',
  templateUrl: './chess-board-editor.component.html',
  styleUrls: ['./chess-board-editor.component.css']
})
export class ChessBoardEditorComponent {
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

    enPassant: (null | Coord) = null;
    flipMode = false;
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

    constructor(){
        this.reset();
    }

    flipBoard() {
        this.flipMode = !this.flipMode;
    }

    reset() {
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
            undefined
        );
    }

    isDoubleClicking = false;
    doubleClickX = -1;
    doubleClickY = -1;
    doubleClickDelete(x: number, y: number){
        let piece = this.chessBoardView[y][x];
        if(piece == FENChar.WhiteKing || piece == FENChar.BlackKing){
            return;
        }
        if(this.isDoubleClicking && this.doubleClickX == x && this.doubleClickY == y){
            if(this.chessBoardView[y][x] == null){
                this.chessBoardView[y][x] = this.lastSelected;
            }else{
                this.chessBoardView[y][x] = null;
            }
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
        let x = Math.floor(($event.dropPoint.x - boardRect.left) / (boardRect.right / 9) ) - 1;
        let y = Math.floor(($event.dropPoint.y - boardRect.top) / (boardRect.right / 9) );
        this.x = x;
        this.y = y;
        if((x < 0 || x > 7 || y < 0 || y > 7)){
            $event.source.reset();
            if(piece != FENChar.WhiteKing && piece != FENChar.BlackKing)
                this.chessBoardView[this.startY][this.startX] = null;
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

        this.checkCastling(piece);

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

    checkCastling(piece: FENChar){
        if(this.chessBoardView[0][4] != FENChar.BlackKing){
                this.blackLongCastle = false;
                this.blackShortCastle = false;
        }
        if(this.chessBoardView[7][4] != FENChar.WhiteKing){
                this.whiteLongCastle = false;
                this.whiteShortCastle = false;
        }
        if(this.chessBoardView[0][0] != FENChar.BlackRook){
            this.blackLongCastle = false;
        }
        if(this.chessBoardView[0][7] != FENChar.BlackRook){
            this.blackShortCastle = false;
        }
        if(this.chessBoardView[7][0] != FENChar.WhiteRook){
            this.whiteLongCastle = false;
        }
        if(this.chessBoardView[7][7] != FENChar.WhiteRook){
            this.whiteShortCastle = false;
        }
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
        if(piece != FENChar.BlackPawn && piece != FENChar.WhitePawn){
            this.enPassant = null;
            return;
        }

        let yChange =this.startY - this.y;
        if(Math.abs(yChange) == 2 && (
            (this.y == 3 && piece == FENChar.BlackPawn)|| 
            (this.y == 4 && piece == FENChar.WhitePawn))){
            this.enPassant = {x: this.x, y: this.y + (yChange / 2)}
        }else{
            this.enPassant = null;
        }
    }

    dragPieceFromBoard($event: CdkDragStart, b: boolean, x: number, y: number){
        this.draggingPieceFromBoard = b;
        this.startX = x;
        this.startY = y;
    }

    loadFromFEN(){let row = 7;
    
            let parts = this.fen.split(" ");
            
            this.whiteTurn = parts[1] == 'w';
    
            let position = parts[0].split('/');
    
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
