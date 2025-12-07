import { HostListener, Injectable } from "@angular/core";
import { NavigationStart, Router } from "@angular/router";
import Konva from 'konva';
import Circle from 'konva';
import Arrow from 'konva';
import { Position } from "../../chess-logic/models";
import { StudyNavigationService } from "../study-navigation/study-navigation.service";
import { SettingsService } from "../settings/settings.service";
import { Layer } from "konva/lib/Layer";
import { ActivateStudyService } from "../study/activate-study.service";
import { BehaviorSubject, of } from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class DrawingService {
    private color: string = 'red';
    private tries = 0;
    private previewLayerData: string = '';
    private stage: Konva.Stage | null = null;
    private strokeWidth = 6;
    private startCoord: coord = {x:0,y:0};
    private stopCoord: coord = {x:0,y:0};
    private scale = 1;
    private flip = false;
    
    private _drawData = new BehaviorSubject<string>('');
    drawData$ = this._drawData.asObservable();
    private _cnavas = new BehaviorSubject<string>('');
    cnavas$ = this._cnavas.asObservable();

    
    private _shape = new BehaviorSubject<string>('none');
    

    shape$ = this._shape.asObservable();
    

    constructor(private router: Router, private studyNavService: StudyNavigationService, 
        private settingsService: SettingsService,
        private activateStudyService: ActivateStudyService){
        this.router.events.subscribe(event => {
            this.stage = null;
              if (event instanceof NavigationStart) {
                this.tries = 0;
                this.color = 'red'
                this.stage = null;
                this.previewLayerData = '';
                this.startCoord = {x:0,y:0};
                this.stopCoord = {x:0,y:0};
            
              }
            });
    }

    clearPreview(){
        this.previewLayerData = "";
    }

    start(x: number, y: number){
        let rect = document.getElementById(this._cnavas.value)?.getBoundingClientRect();

        if(rect){
            let squareSize = (800 / 8) * this.scale;
    
            this.startCoord = <coord>{
                x: Math.abs(Math.floor(((x - rect.left) / (squareSize*this.scale)) * this.scale) - (this.flip ? 0: 7)), 
                y: Math.abs(Math.floor(((y -  rect.top) / (squareSize*this.scale)) * this.scale) - (this.flip ? 7: 0))
            };
        }
    }
    stop(x: number, y: number){
        const rect = document.getElementById(this._cnavas.value)?.getBoundingClientRect();

        if(rect){
            let squareSize = (800 / 8) * this.scale;
            if(x < 0 || y < 0 || x - rect.left > squareSize * 8 || y - rect.bottom > squareSize * 8){
                return;
            }
    
            this.stopCoord = <coord>{
                x: Math.abs(Math.floor(((x - rect.left) / (squareSize*this.scale)) * this.scale) - (this.flip ? 0: 7)), 
                y: Math.abs(Math.floor(((y -  rect.top) / (squareSize*this.scale)) * this.scale) - (this.flip ? 7: 0))
            };
            this.addShape();
        }
    }

    public undo(){
        let index = this._drawData.value.lastIndexOf(';');
        if(index > 0){
            this._drawData.next(this._drawData.value.substring(0, index));
        }else if(this._drawData.value.length > 0){
            this._drawData.next('');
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
            this._drawData.next(this.addCircle(this._drawData.value));
        }else{
            this._drawData.next(this.addArrow(this._drawData.value));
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
            this._drawData.next(plan);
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


    setCanvas(id: string, scale: number = 1): Promise<any> {
        if(id == this._cnavas.value){
            return new Promise((resolve) => {resolve(<any>{})});
        }
        return new Promise((resolve, reject) => {
            const interval = 200;
            let elapsed = 0;

            const check = () => {
                const el = document.getElementById(id);
                if (el) {
                    this.stage = new Konva.Stage({
                        container: id,
                        width: 800 * scale,
                        height: 800 * scale
                    });
                    this.scale = scale;
                    this._cnavas.next(id);
                    resolve(el);
                } else if (elapsed >= 2000) {
                    reject(new Error("Timeout waiting for element: " + id));
                } else {
                    elapsed += interval;
                    setTimeout(check, interval);
                }
            };

            check();
        });
    }

    setDrawData(data: string){
        this._drawData.next(data);
    }

    clear() {
        this.previewLayerData = "";
        if(this.stage){
            this.stage.removeChildren();
        }
    }

    clearStage(){
        this.stage = null;
        this._cnavas.next(crypto.randomUUID());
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
            this.stage?.removeChildren();

            var layer = new Konva.Layer({});

            this.stage.add(layer);

            this._drawData.value.split(';').forEach((s) => {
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

    public setShape(shape: string){
        this._shape.next(shape);
        
        if(this._shape.value == 'none'){
            this.activateStudyService.unlockBaord();
        }else{
            this.activateStudyService.lockBaord();
        }
    }
}

interface coord {
    x: number; 
    y: number;
}