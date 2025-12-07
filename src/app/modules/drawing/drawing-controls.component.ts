import { Component, HostListener, Input } from '@angular/core';
import { PositionService } from '../../services/position.service';
import { SettingsService } from '../settings/settings.service';
import { StudyNavigationService } from '../study-navigation/study-navigation.service';
import { Move, Position } from '../../chess-logic/models';
import Konva from 'Konva';
import { ActivateStudyService } from '../study/activate-study.service';
import { Coord } from '../chess-board/external-board-control.service';

export class Kanvas {
    drawData: string = '';
    canvasId: string = '';
    private color: string = 'red';
    private tries = 0;
    private previewLayerData: string = '';
    private stage: Konva.Stage | null = null;
    private strokeWidth = 6;
    private startCoord: Coord = {x:0,y:0};
    private stopCoord: Coord = {x:0,y:0};
    private scale = 1;
    private flip = false;

    constructor(id: string, scale: number, flip: boolean){
        this.canvasId = id;
        this.scale = scale;
        this.flip = flip;
    }

    openKanvas(): Promise<any> {
        if(this.stage){
            return new Promise((resolve) => {resolve(<any>{})});
        }
        return new Promise((resolve, reject) => {
            const interval = 200;
            let elapsed = 0;

            const check = () => {
                const el = document.getElementById(this.canvasId);
                if (el) {
                    this.stage = new Konva.Stage({
                        container: this.canvasId,
                        width: 800 * this.scale,
                        height: 800 * this.scale
                    });
                    resolve(el);
                } else if (elapsed >= 2000) {
                    reject(new Error("Timeout waiting for element: " + this.canvasId));
                } else {
                    elapsed += interval;
                    setTimeout(check, interval);
                }
            };

            check();
        });
    }

    start(x: number, y: number){
        let rect = document.getElementById(this.canvasId)?.getBoundingClientRect();

        if(rect){
            let squareSize = (800 / 8) * this.scale;
    
            this.startCoord = <Coord>{
                x: Math.abs(Math.floor(((x - rect.left) / (squareSize*this.scale)) * this.scale) - (this.flip ? 0: 7)), 
                y: Math.abs(Math.floor(((y -  rect.top) / (squareSize*this.scale)) * this.scale) - (this.flip ? 7: 0))
            };
        }
    }
    stop(x: number, y: number){
        const rect = document.getElementById(this.canvasId)?.getBoundingClientRect();

        if(rect){
            let squareSize = (800 / 8) * this.scale;
            if(x < 0 || y < 0 || x - rect.left > squareSize * 8 || y - rect.bottom > squareSize * 8){
                return;
            }
    
            this.stopCoord = <Coord>{
                x: Math.abs(Math.floor(((x - rect.left) / (squareSize*this.scale)) * this.scale) - (this.flip ? 0: 7)), 
                y: Math.abs(Math.floor(((y -  rect.top) / (squareSize*this.scale)) * this.scale) - (this.flip ? 7: 0))
            };
            this.addShape();
        }
    }

    public undo(){
        let index = this.drawData.lastIndexOf(';');
        if(index > 0){
            this.drawData = this.drawData.substring(0, index);
        }else if(this.drawData.length > 0){
            this.drawData = '';
        }
        this.draw();
    }

    addShape(){
        if(this.startCoord.x < 0 || this.stopCoord.x < 0
         || this.startCoord.x > 7 || this.stopCoord.x > 7
         || this.stopCoord.y < 0 || this.stopCoord.y < 0
         || this.startCoord.y > 7 || this.stopCoord.y > 7){
            return;
         }
        if(this.startCoord.x == this.stopCoord.x && this.startCoord.y == this.stopCoord.y){
            this.drawData = this.addCircle(this.drawData);
        }else{
            this.drawData = this.addArrow(this.drawData);
        }
        this.draw();
    }
    public addMovePreview(x1:number,y1:number,x2:number,y2:number){
        if(this.stage){
            let plan =  `;arrow.blue.${x1}.${y1}.${x2}.${y2}`;
            this.previewLayerData = this.addOrRemovePlan(plan, this.previewLayerData);
            this.draw();
        }
    }

    drawHint(x:number,y:number){
        if(this.stage){
            let plan = `;circle.blue.${Math.abs(x - (this.flip ? 0 : 7))}.${Math.abs(y - (this.flip ? 7 : 0))}`;
            this.drawData = plan;
            this.draw();
        }
    }

    public addArrow(data: string){
        let dataCopy = data + '';
        if(dataCopy.length > 0){
            dataCopy += ";";
        }
        let plan =  `arrow.${this.color}.${this.startCoord.x}.${this.startCoord.y}.${this.stopCoord.x}.${this.stopCoord.y}`;
        dataCopy = this.addOrRemovePlan(plan, dataCopy);
        return dataCopy;
    }

    public addCircle(data: string){
        let dataCopy = data + '';
        
        if(dataCopy.length > 0){
            dataCopy += ";";
        }
        let plan = `circle.${this.color}.${this.startCoord.x}.${this.startCoord.y}`;
        dataCopy = this.addOrRemovePlan(plan, dataCopy);
        return dataCopy;
    }

    public addOrRemovePlan(plan: string, data: string){
        let dataCopy = data + '';
        let parts = plan.split('.');
        parts[1] = '[^;]*?'
        let regex = parts.join('\\.');
        const pattern = new RegExp(regex);
        let newPlans = dataCopy.replace(pattern, '');
        if(newPlans.length == dataCopy.length){
            if(dataCopy.length > 0){
                dataCopy += ";";
            }
            dataCopy += plan;
        }else{
            dataCopy = newPlans;
        }
        dataCopy = dataCopy.replaceAll(new RegExp(';+', 'g'),";");
        return dataCopy;
    }

    setDrawData(data: string){
        this.drawData = data ;
    }

    clear() {
        this.previewLayerData = "";
        if(this.stage){
            this.stage.removeChildren();
        }
    }

    clearStage(){
        this.stage = null;
        this.canvasId = crypto.randomUUID();
    }

    setInvertedOrientation(flip: boolean){
        this.flip = flip;
    }

    drawOnLayer(layer: Konva.Layer, shape: string){
        let vars = shape.split(".");
        let x = (Math.abs(Number(vars[2]) - (this.flip?0:7))   * 100 + 50)*this.scale;
        let y = (Math.abs(Number(vars[3]) - (this.flip?7:0)) * 100 + 50)*this.scale;
        if(vars[0] == 'circle'){
            let circle = new Konva.Circle({
                x: x,
                y: y,
                radius: 50*this.scale,
                stroke: getComputedStyle(document.documentElement).getPropertyValue('--'+vars[1]).trim(),
                strokeWidth: this.strokeWidth * this.scale
            });
            layer.add(circle);
        }
        if(vars[0] == 'arrow'){
            let x1 = (Math.abs(Number(vars[4]) - (this.flip?0:7)) * 100 + 50) * this.scale;
            let y1 = (Math.abs(Number(vars[5]) - (this.flip?7:0)) * 100 + 50)*this.scale;
            let arrow = new Konva.Arrow({
                points: [
                    x, 
                    y, 
                    x1, 
                    y1],
                fill: getComputedStyle(document.documentElement).getPropertyValue('--'+vars[1]).trim(),
                stroke: getComputedStyle(document.documentElement).getPropertyValue('--'+vars[1]).trim(),
                strokeWidth: this.strokeWidth * this.scale,
                pointerLength: 20 * this.scale,
                pointerWidth: 20 * this.scale
            });
            layer.add(arrow);
        }
    }

    draw() {
        if(this.stage ){
            console.log('her')
            this.stage?.removeChildren();

            var layer = new Konva.Layer({});

            this.stage.add(layer);

            this.drawData.split(';').forEach((s) => {
                this.drawOnLayer(layer, s);
            });


            var previewLayer = new Konva.Layer({});
            this.previewLayerData.split(';').forEach((s) => {
                this.drawOnLayer(previewLayer, s)
            });

            this.stage.add(previewLayer);
        }

        
    }

    public setColor(color: string){
        this.color = color;
    }
}


@Component({
  selector: 'app-drawing-controls',
  templateUrl: './drawing-controls.component.html',
  styleUrls: ['./drawing-controls.component.css']
})
export class DrawingControlsComponent {
  shape: string = 'none';
  color: string = 'red'
  colors = [
    'green','yellow','orange','red','purple','dark-blue'
  ];

  @Input() kanvas: Kanvas | null = null;
  @Input() onDraw: () => void = () => {};

  constructor(){
  }

  isDrawing(){
    let controls = document.getElementById("planning-controls");
    if(controls){
      return !!(
        controls.offsetWidth ||
        controls.offsetHeight ||
        controls.getClientRects().length
      );
    }

    return false;
  }

  @HostListener('window:mousedown', ['$event'])
  onGlobalMouseDown(event: MouseEvent) {
    if(this.isDrawing()){
      this.kanvas?.start(event.clientX, event.clientY);
      this.onDraw();
    }
  }

  @HostListener('window:mouseup', ['$event'])
  onGlobalMouseUp(event: MouseEvent) {
    if(this.isDrawing()){
      this.kanvas?.stop(event.clientX, event.clientY);
      this.onDraw();
    }
  }
  
  undo(){
    if(this.isDrawing()){
      this.kanvas?.undo();
      this.onDraw();
    }
  }

  select(shape: string){
  }

  selectColor(color: string){
    this.color = color;
    this.kanvas?.setColor(color);
  }
}
